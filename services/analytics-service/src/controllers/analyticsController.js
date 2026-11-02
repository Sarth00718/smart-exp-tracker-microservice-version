import axios from 'axios';
import DashboardSummary from '../models/DashboardSummary.js';
import { calculateSpendingScore, detectBehavioralPatterns, predictFutureExpenses, getHeatmapData } from '../utils/analytics.js';
import { getRedisClient, getCachedOrFetch } from '../../../../shared/utils/redis.js';
import { config } from '../config/env.js';

const redis = getRedisClient(config.redisUrl);

export const getDashboard = async (req, res, next) => {
  try {
    const cacheKey = `analytics:dashboard:${req.userId}`;

    const dashboardData = await getCachedOrFetch(redis, cacheKey, async () => {
      // 1. Check materialized view in MongoDB
      let summary = await DashboardSummary.findOne({ userId: req.userId });
      
      // If summary exists and is recent (< 2 minutes old), return it
      if (summary && (Date.now() - new Date(summary.calculatedAt).getTime() < 120000)) {
        return formatSummaryResponse(summary);
      }

      // 2. Fetch data from internal services to refresh materialized view
      const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
      const timeout = 3000;

      const [expSummaryRes, incSummaryRes, expCategoriesRes, expFilterRes, budgetsRes, goalsRes, achRes] = await Promise.allSettled([
        axios.get(`${config.services.expense}/expenses/summary`, { headers, timeout }),
        axios.get(`${config.services.income}/income/summary`, { headers, timeout }),
        axios.get(`${config.services.expense}/expenses/categories`, { headers, timeout }),
        axios.get(`${config.services.expense}/expenses/filter`, { headers, timeout }),
        axios.get(`${config.services.budget}/budgets`, { headers, timeout }),
        axios.get(`${config.services.goals}/goals/stats`, { headers, timeout }),
        axios.get(`${config.services.achievement}/achievements`, { headers, timeout })
      ]);

      const totalExpenses = expSummaryRes.status === 'fulfilled' ? (expSummaryRes.value.data?.total || 0) : 0;
      const totalExpenseCount = expSummaryRes.status === 'fulfilled' ? (expSummaryRes.value.data?.count || 0) : 0;
      
      const totalIncome = incSummaryRes.status === 'fulfilled' ? (incSummaryRes.value.data?.total || 0) : 0;
      const totalIncomeCount = incSummaryRes.status === 'fulfilled' ? (incSummaryRes.value.data?.count || 0) : 0;

      const categories = expCategoriesRes.status === 'fulfilled' ? (expCategoriesRes.value.data || []) : [];
      const allExpenses = expFilterRes.status === 'fulfilled' ? (expFilterRes.value.data || []) : [];

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      let monthExpenses = 0;
      let monthExpenseCount = 0;
      let recentExpenseCount = 0;
      const categoryMap = {};

      allExpenses.forEach((exp) => {
        const d = new Date(exp.date);
        categoryMap[exp.category] = (categoryMap[exp.category] || 0) + exp.amount;
        if (d >= startOfMonth) {
          monthExpenses += exp.amount;
          monthExpenseCount++;
        }
        if (d >= sevenDaysAgo) {
          recentExpenseCount++;
        }
      });

      const topCategories = Object.entries(categoryMap)
        .map(([cat, total]) => ({
          category: cat,
          total: Math.round(total * 100) / 100,
          percentage: totalExpenses > 0 ? Math.round((total / totalExpenses) * 1000) / 10 : 0
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

      const budgetCount = budgetsRes.status === 'fulfilled' ? (budgetsRes.value.data?.budgets?.length || 0) : 0;
      const goalsCount = goalsRes.status === 'fulfilled' ? (goalsRes.value.data?.totalGoals || 0) : 0;
      const achievementsCount = achRes.status === 'fulfilled' ? (achRes.value.data?.earned?.length || 0) : 0;

      summary = await DashboardSummary.findOneAndUpdate(
        { userId: req.userId },
        {
          totalExpenses: Math.round(totalExpenses * 100) / 100,
          totalIncome: Math.round(totalIncome * 100) / 100,
          monthExpenses: Math.round(monthExpenses * 100) / 100,
          monthIncome: Math.round(totalIncome * 100) / 100, // Monthly estimated
          totalExpenseCount,
          totalIncomeCount,
          monthExpenseCount,
          monthIncomeCount: totalIncomeCount,
          recentExpenseCount,
          recentIncomeCount: 1,
          categoryBreakdown: categoryMap,
          topCategories,
          categoryCount: categories.length,
          budgetCount,
          goalsCount,
          achievementsCount,
          calculatedAt: new Date()
        },
        { upsert: true, new: true }
      );

      return formatSummaryResponse(summary);
    }, 60); // 60s Redis cache TTL

    res.json(dashboardData);
  } catch (error) {
    next(error);
  }
};

const formatSummaryResponse = (summary) => {
  const totalExpenses = summary.totalExpenses || 0;
  const totalIncome = summary.totalIncome || 0;
  const monthExpenses = summary.monthExpenses || 0;
  const monthIncome = summary.monthIncome || 0;

  const savingsRate = totalIncome > 0
    ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10
    : 0;

  const categoryBreakdown = summary.categoryBreakdown instanceof Map
    ? Object.fromEntries(summary.categoryBreakdown)
    : (summary.categoryBreakdown || {});

  return {
    totalExpenses,
    totalIncome,
    netBalance: Math.round((totalIncome - totalExpenses) * 100) / 100,
    savingsRate,
    monthExpenses,
    monthIncome,
    monthNetBalance: Math.round((monthIncome - monthExpenses) * 100) / 100,
    categoryBreakdown,
    topCategories: summary.topCategories || [],
    categoryCount: summary.categoryCount || 0,
    recentExpenseCount: summary.recentExpenseCount || 0,
    recentIncomeCount: summary.recentIncomeCount || 0,
    budgetCount: summary.budgetCount || 0,
    goalsCount: summary.goalsCount || 0,
    achievementsCount: summary.achievementsCount || 0,
    totalExpenseCount: summary.totalExpenseCount || 0,
    totalIncomeCount: summary.totalIncomeCount || 0,
    monthExpenseCount: summary.monthExpenseCount || 0,
    monthIncomeCount: summary.monthIncomeCount || 0,
    calculatedAt: summary.calculatedAt || new Date().toISOString()
  };
};

export const getHeatmap = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const cacheKey = `analytics:heatmap:${req.userId}:${year}:${month}`;

    const data = await getCachedOrFetch(redis, cacheKey, async () => {
      const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
        params: {
          startDate: new Date(year, month - 1, 1).toISOString(),
          endDate: new Date(year, month, 0, 23, 59, 59).toISOString()
        },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 3000
      });
      return getHeatmapData(resp.data || [], year, month);
    }, 120);

    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getPatterns = async (req, res, next) => {
  try {
    const cacheKey = `analytics:patterns:${req.userId}`;

    const data = await getCachedOrFetch(redis, cacheKey, async () => {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
        params: { startDate: threeMonthsAgo.toISOString() },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 3000
      });
      const expenses = (resp.data || []).slice(0, 200);
      return { patterns: detectBehavioralPatterns(expenses) };
    }, 300);

    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getPredictions = async (req, res, next) => {
  try {
    const months = parseInt(req.query.months) || 3;
    const cacheKey = `analytics:predictions:${req.userId}:${months}`;

    const data = await getCachedOrFetch(redis, cacheKey, async () => {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
        params: { startDate: sixMonthsAgo.toISOString() },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 3000
      });
      return { predictions: predictFutureExpenses(resp.data || [], months) };
    }, 300);

    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const getScore = async (req, res, next) => {
  try {
    const cacheKey = `analytics:score:${req.userId}`;

    const data = await getCachedOrFetch(redis, cacheKey, async () => {
      const threeMonthsAgo = new Date();
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

      const resp = await axios.get(`${config.services.expense}/expenses/filter`, {
        params: { startDate: threeMonthsAgo.toISOString() },
        headers: { 'x-user-id': req.userId, Authorization: req.headers['authorization'] },
        timeout: 3000
      });

      const score = calculateSpendingScore(resp.data || []);
      if (score === null) {
        return { score: null, rating: 'No Data Yet', color: '#94a3b8', maxScore: 100, message: 'Start tracking expenses to see your financial health score' };
      }

      let rating, color;
      if (score >= 80) { rating = 'Excellent'; color = '#10b981'; }
      else if (score >= 60) { rating = 'Good'; color = '#3b82f6'; }
      else if (score >= 40) { rating = 'Fair'; color = '#f59e0b'; }
      else { rating = 'Needs Improvement'; color = '#ef4444'; }

      return { score, rating, color, maxScore: 100 };
    }, 300);

    res.json(data);
  } catch (error) {
    res.json({ score: null, rating: 'Good', color: '#3b82f6', maxScore: 100 });
  }
};

