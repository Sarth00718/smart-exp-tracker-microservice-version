import { parseVoiceCommand, validateExpenseData } from '../utils/voiceParser.js';
import Expense from '../models/Expense.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const parseVoice = async (req, res, next) => {
  try {
    const { transcript } = req.body;
    if (!transcript) return res.status(400).json({ error: 'Transcript is required' });

    const parsedData = parseVoiceCommand(transcript);
    res.json({
      success: true,
      data: parsedData,
      message: parsedData.needsReview 
        ? 'Please review and confirm the details' 
        : 'Expense parsed successfully'
    });
  } catch (error) {
    next(error);
  }
};

export const createVoiceExpense = async (req, res, next) => {
  try {
    const { transcript, date } = req.body;
    if (!transcript) return res.status(400).json({ error: 'Transcript is required' });

    const parsedData = parseVoiceCommand(transcript);
    const validation = validateExpenseData(parsedData);
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'Invalid expense data from voice command',
        details: validation.errors,
        parsedData
      });
    }

    const expense = await Expense.create({
      userId: req.userId,
      amount: parsedData.amount,
      category: parsedData.category,
      description: parsedData.description,
      date: date ? new Date(date) : (parsedData.date ? new Date(parsedData.date) : new Date()),
      paymentMode: parsedData.paymentMode || 'Cash',
      tags: parsedData.tags || ['voice-entry']
    });

    publishEvent(EVENTS.EXPENSE_CREATED, {
      expenseId: expense._id.toString(),
      userId: req.userId.toString(),
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      paymentMode: expense.paymentMode
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Expense created successfully from voice command',
      expense
    });
  } catch (error) {
    next(error);
  }
};

