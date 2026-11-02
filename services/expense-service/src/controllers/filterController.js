import SavedFilter from '../models/SavedFilter.js';
import Expense from '../models/Expense.js';

export const getFilters = async (req, res, next) => {
  try {
    const filters = await SavedFilter.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(filters);
  } catch (error) {
    next(error);
  }
};

export const createFilter = async (req, res, next) => {
  try {
    const { name, filters, isDefault } = req.body;
    if (!name) return res.status(400).json({ error: 'Filter name is required' });

    if (isDefault) {
      await SavedFilter.updateMany({ userId: req.userId }, { isDefault: false });
    }

    const savedFilter = await SavedFilter.create({
      userId: req.userId,
      name,
      filters: filters || {},
      isDefault: Boolean(isDefault)
    });

    res.status(201).json(savedFilter);
  } catch (error) {
    next(error);
  }
};

export const updateFilter = async (req, res, next) => {
  try {
    const { name, filters, isDefault } = req.body;
    if (isDefault) {
      await SavedFilter.updateMany({ userId: req.userId }, { isDefault: false });
    }
    const savedFilter = await SavedFilter.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { ...(name && { name }), ...(filters && { filters }), ...(isDefault !== undefined && { isDefault }) },
      { new: true }
    );
    if (!savedFilter) return res.status(404).json({ error: 'Filter not found' });
    res.json(savedFilter);
  } catch (error) {
    next(error);
  }
};

export const deleteFilter = async (req, res, next) => {
  try {
    const result = await SavedFilter.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!result) return res.status(404).json({ error: 'Filter not found' });
    res.json({ message: 'Filter deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const advancedSearch = async (req, res, next) => {
  try {
    const { dateRange, amountRange, categories, paymentModes, tags, searchText, page = 1, limit = 50 } = req.body;
    const query = { userId: req.userId };

    if (dateRange?.start || dateRange?.end) {
      query.date = {};
      if (dateRange.start) query.date.$gte = new Date(dateRange.start);
      if (dateRange.end) query.date.$lte = new Date(dateRange.end);
    }

    if (amountRange?.min !== undefined || amountRange?.max !== undefined) {
      query.amount = {};
      if (amountRange.min !== undefined) query.amount.$gte = amountRange.min;
      if (amountRange.max !== undefined) query.amount.$lte = amountRange.max;
    }

    if (categories?.length > 0) query.category = { $in: categories };
    if (paymentModes?.length > 0) query.paymentMode = { $in: paymentModes };
    if (tags?.length > 0) query.tags = { $in: tags };
    if (searchText) query.$text = { $search: searchText };

    const skip = (page - 1) * limit;
    const [expenses, total] = await Promise.all([
      Expense.find(query).sort({ date: -1 }).skip(skip).limit(limit),
      Expense.countDocuments(query)
    ]);

    res.json({
      expenses,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    next(error);
  }
};

export const quickFilter = async (req, res, next) => {
  try {
    const { preset } = req.params;
    const now = new Date();
    let startDate = new Date();

    switch (preset) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'yesterday':
        startDate.setDate(now.getDate() - 1);
        startDate.setHours(0, 0, 0, 0);
        now.setDate(now.getDate() - 1);
        now.setHours(23, 59, 59, 999);
        break;
      case 'last7days':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'last30days':
        startDate.setDate(now.getDate() - 30);
        break;
      case 'thisMonth':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'lastMonth':
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        now.setMonth(now.getMonth(), 0);
        now.setHours(23, 59, 59, 999);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    const expenses = await Expense.find({
      userId: req.userId,
      date: { $gte: startDate, $lte: now }
    }).sort({ date: -1 });

    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

