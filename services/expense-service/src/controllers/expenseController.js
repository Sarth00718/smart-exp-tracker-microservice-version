import Expense from '../models/Expense.js';
import { validateAmount, buildDateFilter, buildPagination, formatPaginationResponse } from '../utils/helpers.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const getAllExpenses = async (req, res, next) => {
  try {
    const { page, limit, skip } = buildPagination(req.query);
    const query = { userId: req.userId, ...buildDateFilter(req.query) };

    if (req.query.category) query.category = req.query.category;

    const total = await Expense.countDocuments(query);
    const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit);

    res.json({ data: expenses, pagination: formatPaginationResponse(total, page, limit) });
  } catch (error) {
    next(error);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    const { date, category, amount, description, isRecurring, paymentMode, tags } = req.body;

    if (!date || !category || !amount) {
      return res.status(400).json({ error: 'Date, category, and amount are required' });
    }

    const amountValidation = validateAmount(amount);
    if (!amountValidation.valid) return res.status(400).json({ error: amountValidation.error });

    const expense = await Expense.create({
      userId: req.userId,
      date: new Date(date),
      category,
      amount: amountValidation.value,
      description: description || '',
      isRecurring: isRecurring || false,
      paymentMode: paymentMode || 'Cash',
      tags: tags || []
    });

    // Publish domain event asynchronously
    publishEvent(EVENTS.EXPENSE_CREATED, {
      expenseId: expense._id.toString(),
      userId: req.userId.toString(),
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      paymentMode: expense.paymentMode
    }).catch(() => {});

    res.status(201).json(expense);
  } catch (error) {
    next(error);
  }
};

export const updateExpense = async (req, res, next) => {
  try {
    const { date, category, amount, description, isRecurring, paymentMode, tags } = req.body;
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.userId });

    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    if (date) expense.date = new Date(date);
    if (category) expense.category = category;
    if (amount !== undefined) {
      const v = validateAmount(amount);
      if (!v.valid) return res.status(400).json({ error: v.error });
      expense.amount = v.value;
    }
    if (description !== undefined) expense.description = description;
    if (isRecurring !== undefined) expense.isRecurring = isRecurring;
    if (paymentMode) expense.paymentMode = paymentMode;
    if (tags) expense.tags = tags;

    await expense.save();

    publishEvent(EVENTS.EXPENSE_UPDATED, {
      expenseId: expense._id.toString(),
      userId: req.userId.toString(),
      amount: expense.amount,
      category: expense.category,
      date: expense.date
    }).catch(() => {});

    res.json(expense);
  } catch (error) {
    next(error);
  }
};

export const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });

    publishEvent(EVENTS.EXPENSE_DELETED, {
      expenseId: expense._id.toString(),
      userId: req.userId.toString(),
      amount: expense.amount,
      category: expense.category,
      date: expense.date
    }).catch(() => {});

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const deleteAllExpenses = async (req, res, next) => {
  try {
    const result = await Expense.deleteMany({ userId: req.userId });

    publishEvent(EVENTS.ALL_EXPENSES_DELETED, {
      userId: req.userId.toString(),
      deletedCount: result.deletedCount
    }).catch(() => {});

    res.json({ message: 'All expenses deleted successfully', deletedCount: result.deletedCount });
  } catch (error) {
    next(error);
  }
};

export const filterExpenses = async (req, res, next) => {
  try {
    const query = { userId: req.userId, ...buildDateFilter(req.query) };
    if (req.query.category) query.category = req.query.category;
    if (req.query.minAmount || req.query.maxAmount) {
      query.amount = {};
      if (req.query.minAmount) query.amount.$gte = parseFloat(req.query.minAmount);
      if (req.query.maxAmount) query.amount.$lte = parseFloat(req.query.maxAmount);
    }
    const expenses = await Expense.find(query).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

export const getCategories = async (req, res, next) => {
  try {
    const categories = await Expense.distinct('category', { userId: req.userId });
    res.json(categories);
  } catch (error) {
    next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const query = { userId: req.userId, ...buildDateFilter(req.query) };
    const expenses = await Expense.find(query);
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const count = expenses.length;
    const average = count > 0 ? total / count : 0;
    res.json({
      total: Math.round(total * 100) / 100,
      count,
      average: Math.round(average * 100) / 100
    });
  } catch (error) {
    next(error);
  }
};

export const getRecentExpenses = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.params.limit) || 5, 50);
    const expenses = await Expense.find({ userId: req.userId }).sort({ date: -1 }).limit(limit);
    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

export const searchExpenses = async (req, res, next) => {
  try {
    const { query, startDate, endDate } = req.body;
    const filter = { userId: req.userId };
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    if (query) {
      filter.$text = { $search: query };
    }
    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

