import Income from '../models/Income.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

const validateAmount = (amount) => {
  const num = parseFloat(amount);
  if (isNaN(num)) return { valid: false, error: 'Amount must be a valid number' };
  if (num < 0) return { valid: false, error: 'Amount cannot be negative' };
  return { valid: true, value: Math.round(num * 100) / 100 };
};

const buildDateFilter = (query) => {
  const filter = {};
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) filter.date.$lte = new Date(query.endDate);
  }
  return filter;
};

const buildPagination = (query) => {
  const page = parseInt(query.page) || 1;
  const limit = Math.min(parseInt(query.limit) || 50, 10000);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const getAllIncome = async (req, res, next) => {
  try {
    const { page, limit, skip } = buildPagination(req.query);
    const query = { userId: req.userId, ...buildDateFilter(req.query) };
    if (req.query.source) query.source = req.query.source;

    const total = await Income.countDocuments(query);
    const income = await Income.find(query).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit);

    res.json({
      data: income,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

export const createIncome = async (req, res, next) => {
  try {
    const { date, source, amount, description, isRecurring } = req.body;
    if (!date || !source || !amount) {
      return res.status(400).json({ error: 'Date, source, and amount are required' });
    }

    const v = validateAmount(amount);
    if (!v.valid) return res.status(400).json({ error: v.error });

    const income = await Income.create({
      userId: req.userId,
      date: new Date(date),
      source,
      amount: v.value,
      description: description || '',
      isRecurring: isRecurring || false
    });

    publishEvent(EVENTS.INCOME_CREATED, {
      incomeId: income._id.toString(),
      userId: req.userId.toString(),
      amount: income.amount,
      source: income.source,
      date: income.date
    }).catch(() => { });

    res.status(201).json(income);
  } catch (error) {
    next(error);
  }
};

export const updateIncome = async (req, res, next) => {
  try {
    const { date, source, amount, description, isRecurring } = req.body;
    const income = await Income.findOne({ _id: req.params.id, userId: req.userId });
    if (!income) return res.status(404).json({ error: 'Income not found' });

    if (date) income.date = new Date(date);
    if (source) income.source = source;
    if (amount !== undefined) {
      const v = validateAmount(amount);
      if (!v.valid) return res.status(400).json({ error: v.error });
      income.amount = v.value;
    }
    if (description !== undefined) income.description = description;
    if (isRecurring !== undefined) income.isRecurring = isRecurring;

    await income.save();

    publishEvent(EVENTS.INCOME_UPDATED, {
      incomeId: income._id.toString(),
      userId: req.userId.toString(),
      amount: income.amount,
      source: income.source,
      date: income.date
    }).catch(() => { });

    res.json(income);
  } catch (error) {
    next(error);
  }
};

export const deleteIncome = async (req, res, next) => {
  try {
    const income = await Income.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!income) return res.status(404).json({ error: 'Income not found' });

    publishEvent(EVENTS.INCOME_DELETED, {
      incomeId: income._id.toString(),
      userId: req.userId.toString(),
      amount: income.amount,
      source: income.source,
      date: income.date
    }).catch(() => { });

    res.json({ message: 'Income deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getSources = async (req, res, next) => {
  try {
    const sources = await Income.distinct('source', { userId: req.userId });
    res.json(sources);
  } catch (error) {
    next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const query = { userId: req.userId, ...buildDateFilter(req.query) };
    const items = await Income.find(query);
    const total = items.reduce((sum, inc) => sum + inc.amount, 0);
    const count = items.length;
    const average = count > 0 ? total / count : 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const thisMonthItems = await Income.find({
      userId: req.userId,
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });
    const thisMonthTotal = thisMonthItems.reduce((sum, inc) => sum + inc.amount, 0);
    const sources = await Income.distinct('source', { userId: req.userId });

    res.json({
      total: Math.round(total * 100) / 100,
      total_income: Math.round(total * 100) / 100,
      this_month: Math.round(thisMonthTotal * 100) / 100,
      count,
      average: Math.round(average * 100) / 100,
      sources: sources || []
    });
  } catch (error) {
    next(error);
  }
};

