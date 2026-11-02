import crypto from 'crypto';
import axios from 'axios';
import ChatHistory from '../models/ChatHistory.js';
import { callAIWithRetry } from '../utils/aiService.js';
import { parseFinanceQuery } from '../utils/nlp.js';
import { calculateSpendingScore } from '../utils/analytics.js';
import { config } from '../config/env.js';

export const chat = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let conversation;
    if (conversationId) {
      conversation = await ChatHistory.findOne({ userId: req.userId, conversationId });
    }

    if (!conversation) {
      conversation = new ChatHistory({
        userId: req.userId,
        conversationId: conversationId || crypto.randomUUID(),
        title: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
        messages: []
      });
    }

    conversation.messages.push({
      role: 'user',
      content: message.trim(),
      timestamp: new Date()
    });

    // Fetch user context from internal microservices
    const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
    const timeout = 2500;

    const [expRes, incRes, budRes, goalRes] = await Promise.allSettled([
      axios.get(`${config.services.expense}/expenses/filter`, { headers, timeout }),
      axios.get(`${config.services.income}/income`, { params: { limit: 500 }, headers, timeout }),
      axios.get(`${config.services.budget}/budgets`, { headers, timeout }),
      axios.get(`${config.services.goals}/goals`, { headers, timeout })
    ]);

    const expenses = expRes.status === 'fulfilled' ? expRes.value.data : [];
    const incomes = incRes.status === 'fulfilled' ? (incRes.value.data?.data || incRes.value.data) : [];
    const budgets = budRes.status === 'fulfilled' ? budRes.value.data?.budgets : [];
    const goals = goalRes.status === 'fulfilled' ? goalRes.value.data?.goals : [];

    const spendingScore = calculateSpendingScore(expenses);
    const parsedQuery = parseFinanceQuery(message, expenses, incomes);

    let aiResult;
    try {
      aiResult = await callAIWithRetry(
        message,
        { expenses, incomes, budgets, goals, spendingScore, parsedQuery },
        conversation.messages.slice(-6)
      );
    } catch (e) {
      aiResult = {
        response: parsedQuery.answer || "I'm having trouble connecting to my AI intelligence provider, but here is what I found in your records: " + (parsedQuery.summary || "You have " + expenses.length + " expenses logged."),
        apiUsed: 'rule-based'
      };
    }

    conversation.messages.push({
      role: 'assistant',
      content: aiResult.response,
      timestamp: new Date(),
      apiUsed: aiResult.apiUsed || 'groq'
    });

    await conversation.save();

    res.json({
      response: aiResult.response,
      conversationId: conversation.conversationId,
      apiUsed: aiResult.apiUsed,
      followUpQuestions: aiResult.followUpQuestions || [],
      suggestedActions: aiResult.suggestedActions || []
    });
  } catch (error) {
    next(error);
  }
};

export const getSuggestions = async (req, res, next) => {
  try {
    const { type = 'general' } = req.query;
    const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
    const expRes = await axios.get(`${config.services.expense}/expenses/summary`, { headers, timeout: 2000 }).catch(() => ({ data: { total: 0 } }));
    const total = expRes.data?.total || 0;

    res.json({
      type,
      suggestions: [
        { title: 'Track daily expenses', description: 'Consistently logging expenses improves your score.' },
        { title: 'Review category limits', description: 'Keep an eye on Food and Transport to avoid overruns.' },
        { title: 'Build savings', description: `Your current total tracked expenses stand at $${total}. Setting an emergency fund goal is recommended.` }
      ]
    });
  } catch (error) {
    next(error);
  }
};

export const listConversations = async (req, res, next) => {
  try {
    const conversations = await ChatHistory.find({ userId: req.userId, isActive: true })
      .select('conversationId title lastMessageAt')
      .sort({ lastMessageAt: -1 })
      .limit(20);
    res.json(conversations);
  } catch (error) {
    next(error);
  }
};

export const createConversation = async (req, res, next) => {
  try {
    const { initialMessage } = req.body;
    const conversation = await ChatHistory.create({
      userId: req.userId,
      conversationId: crypto.randomUUID(),
      title: initialMessage ? initialMessage.substring(0, 50) : 'New Conversation',
      messages: initialMessage ? [{ role: 'user', content: initialMessage, timestamp: new Date() }] : []
    });
    res.status(201).json(conversation);
  } catch (error) {
    next(error);
  }
};

export const getConversation = async (req, res, next) => {
  try {
    const conversation = await ChatHistory.findOne({
      userId: req.userId,
      conversationId: req.params.conversationId
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conversation);
  } catch (error) {
    next(error);
  }
};

export const deleteConversation = async (req, res, next) => {
  try {
    await ChatHistory.findOneAndDelete({
      userId: req.userId,
      conversationId: req.params.conversationId
    });
    res.json({ message: 'Conversation deleted successfully' });
  } catch (error) {
    next(error);
  }
};

