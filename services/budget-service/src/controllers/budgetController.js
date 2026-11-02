import axios from 'axios';
import Budget from '../models/Budget.js';
import CategorySpending from '../models/CategorySpending.js';
import { config } from '../config/env.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const getAllBudgets = async (req, res, next) => {
  try {
    const budgets = await Budget.find({ userId: req.userId });
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const spendingMap = {};

    // 1. Try querying Expense Service for live data
    try {
      const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
        params: { startDate: startOfMonth, endDate: endOfMonth },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 2000
      });
      if (Array.isArray(resp.data)) {
        resp.data.forEach((exp) => {
          spendingMap[exp.category] = (spendingMap[exp.category] || 0) + exp.amount;
        });
      }
    } catch (e) {
      // 2. Fall back to local materialized view in CategorySpending
      const cachedSpendings = await CategorySpending.find({ userId: req.userId, monthKey });
      cachedSpendings.forEach((c) => {
        spendingMap[c.category] = c.spent;
      });
    }

    const result = budgets.map((b) => {
      const spent = spendingMap[b.category] || 0;
      const remaining = Math.max(0, b.monthlyBudget - spent);
      const percentage = b.monthlyBudget > 0 ? Math.min(100, (spent / b.monthlyBudget) * 100) : 0;
      return {
        _id: b._id,
        category: b.category,
        budget: b.monthlyBudget,
        spent: Math.round(spent * 100) / 100,
        remaining: Math.round(remaining * 100) / 100,
        percentage: Math.round(percentage * 10) / 10,
        status: spent > b.monthlyBudget ? 'over' : 'under'
      };
    });

    res.json({ budgets: result });
  } catch (error) {
    next(error);
  }
};

export const createBudget = async (req, res, next) => {
  try {
    const { category, monthlyBudget } = req.body;
    if (!category || !monthlyBudget) {
      return res.status(400).json({ error: 'Category and monthly budget are required' });
    }
    const budgetAmount = parseFloat(monthlyBudget);
    if (budgetAmount <= 0) {
      return res.status(400).json({ error: 'Budget must be positive' });
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.userId, category },
      { monthlyBudget: budgetAmount },
      { new: true, upsert: true }
    );

    publishEvent(EVENTS.BUDGET_CREATED, {
      budgetId: budget._id.toString(),
      userId: req.userId.toString(),
      category: budget.category,
      monthlyBudget: budget.monthlyBudget
    }).catch(() => {});

    res.json(budget);
  } catch (error) {
    next(error);
  }
};

export const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ userId: req.userId, category: req.params.category });
    if (!budget) return res.status(404).json({ error: 'Budget not found' });

    publishEvent(EVENTS.BUDGET_DELETED, {
      userId: req.userId.toString(),
      category: req.params.category
    }).catch(() => {});

    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getBudgetRecommendations = async (req, res, next) => {
  try {
    let expenses = [];
    try {
      const resp = await axios.get(`${config.services.expense}/expenses`, {
        params: { limit: 1000 },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 3000
      });
      expenses = resp.data?.data || resp.data || [];
    } catch (e) {
      expenses = [];
    }

    if (expenses.length === 0) {
      return res.json({
        hasData: false,
        message: 'No expense data available. Start tracking expenses to get personalized budget recommendations.',
        recommendations: []
      });
    }

    const monthlyData = {};
    expenses.forEach(exp => {
      const expDate = new Date(exp.date);
      const monthKey = `${expDate.getFullYear()}-${String(expDate.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyData[monthKey]) monthlyData[monthKey] = {};
      monthlyData[monthKey][exp.category] = (monthlyData[monthKey][exp.category] || 0) + exp.amount;
    });

    const monthsCount = Math.max(1, Object.keys(monthlyData).length);
    const categoryTotals = {};
    Object.values(monthlyData).forEach(monthObj => {
      Object.entries(monthObj).forEach(([cat, amt]) => {
        categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
      });
    });

    const recommendations = Object.entries(categoryTotals).map(([cat, total]) => {
      const avg = Math.round(total / monthsCount);
      const recommended = Math.round(avg * 0.9); // Target 10% reduction recommendation
      return {
        category: cat,
        currentAverage: avg,
        recommendedBudget: recommended,
        reason: `Based on your ${monthsCount}-month spending average of $${avg}. Setting a $${recommended} budget helps achieve 10% savings.`
      };
    });

    res.json({
      hasData: true,
      monthsOfData: monthsCount,
      recommendations
    });
  } catch (error) {
    next(error);
  }
};

