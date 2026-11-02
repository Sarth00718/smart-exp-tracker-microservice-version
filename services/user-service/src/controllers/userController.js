import axios from 'axios';
import UserProfile from '../models/UserProfile.js';
import { config } from '../config/env.js';

export const getProfileStats = async (req, res, next) => {
  try {
    const headers = { 'x-user-id': req.userId, Authorization: req.headers['authorization'] };
    const timeout = 2000;

    const [expenseRes, budgetRes, goalRes] = await Promise.allSettled([
      axios.get(`${config.services.expense}/expenses/summary`, { headers, timeout }),
      axios.get(`${config.services.budget}/budgets`, { headers, timeout }),
      axios.get(`${config.services.goals}/goals/stats`, { headers, timeout })
    ]);

    const expenseCount = expenseRes.status === 'fulfilled' ? (expenseRes.value.data?.count || 0) : 0;
    const budgetCount = budgetRes.status === 'fulfilled' ? (budgetRes.value.data?.budgets?.length || 0) : 0;
    const goalCount = goalRes.status === 'fulfilled' ? (goalRes.value.data?.totalGoals || 0) : 0;

    res.json({
      expenses: expenseCount,
      budgets: budgetCount,
      goals: goalCount
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { fullName, email, picture } = req.body;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const profile = await UserProfile.findOneAndUpdate(
      { userId: req.userId },
      {
        fullName: fullName.trim(),
        email: email.toLowerCase().trim(),
        ...(picture !== undefined && { picture })
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: profile }
    });
  } catch (error) {
    next(error);
  }
};

export const getPreferences = async (req, res, next) => {
  try {
    const profile = await UserProfile.findOne({ userId: req.userId });
    res.json({
      colorScheme: profile?.preferences?.colorScheme || 'blue'
    });
  } catch (error) {
    next(error);
  }
};

export const updatePreferences = async (req, res, next) => {
  try {
    const { colorScheme } = req.body;
    const allowed = ['blue', 'green', 'purple', 'orange', 'pink'];

    if (!allowed.includes(colorScheme)) {
      return res.status(400).json({ error: 'Invalid color scheme' });
    }

    const profile = await UserProfile.findOneAndUpdate(
      { userId: req.userId },
      { 'preferences.colorScheme': colorScheme },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      preferences: profile.preferences
    });
  } catch (error) {
    next(error);
  }
};

