import Goal from '../models/Goal.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const getAllGoals = async (req, res, next) => {
  try {
    const goals = await Goal.find({ userId: req.userId }).sort({ createdAt: -1 });
    const result = goals.map((goal) => {
      const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
      let daysLeft = null;
      let neededPerDay = 0;
      if (goal.deadline) {
        daysLeft = Math.max(0, Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24)));
        if (daysLeft > 0 && goal.currentAmount < goal.targetAmount) {
          neededPerDay = (goal.targetAmount - goal.currentAmount) / daysLeft;
        }
      }
      return {
        id: goal._id,
        name: goal.name,
        target: goal.targetAmount,
        current: goal.currentAmount,
        percentage: Math.round(percentage * 10) / 10,
        daysLeft,
        neededPerDay: Math.round(neededPerDay * 100) / 100,
        deadline: goal.deadline
      };
    });
    res.json({ goals: result });
  } catch (error) {
    next(error);
  }
};

export const createGoal = async (req, res, next) => {
  try {
    const { name, targetAmount, currentAmount, deadline } = req.body;
    if (!name || !targetAmount) {
      return res.status(400).json({ error: 'Name and target amount are required' });
    }
    if (targetAmount <= 0) {
      return res.status(400).json({ error: 'Target amount must be positive' });
    }

    const goal = await Goal.create({
      userId: req.userId,
      name,
      targetAmount: parseFloat(targetAmount),
      currentAmount: parseFloat(currentAmount) || 0,
      deadline: deadline ? new Date(deadline) : null
    });

    publishEvent(EVENTS.GOAL_CREATED, {
      goalId: goal._id.toString(),
      userId: req.userId.toString(),
      name: goal.name,
      targetAmount: goal.targetAmount
    }).catch(() => {});

    res.status(201).json(goal);
  } catch (error) {
    next(error);
  }
};

export const updateGoal = async (req, res, next) => {
  try {
    const { currentAmount, name, targetAmount, deadline } = req.body;
    const goal = await Goal.findOne({ _id: req.params.id, userId: req.userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    if (currentAmount !== undefined) goal.currentAmount = parseFloat(currentAmount);
    if (name) goal.name = name;
    if (targetAmount) goal.targetAmount = parseFloat(targetAmount);
    if (deadline !== undefined) goal.deadline = deadline ? new Date(deadline) : null;

    await goal.save();

    // Check completion
    if (goal.currentAmount >= goal.targetAmount) {
      publishEvent(EVENTS.GOAL_COMPLETED, {
        goalId: goal._id.toString(),
        userId: req.userId.toString(),
        name: goal.name,
        targetAmount: goal.targetAmount,
        savedAmount: goal.currentAmount
      }).catch(() => {});
    }

    res.json(goal);
  } catch (error) {
    next(error);
  }
};

export const deleteGoal = async (req, res, next) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    res.json({ message: 'Goal deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getGoalStats = async (req, res, next) => {
  try {
    const goals = await Goal.find({ userId: req.userId });
    const totalGoals = goals.length;
    const completedGoals = goals.filter((g) => g.currentAmount >= g.targetAmount).length;
    const inProgressGoals = totalGoals - completedGoals;
    const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    res.json({
      totalGoals,
      completedGoals,
      inProgressGoals,
      totalTarget: Math.round(totalTarget * 100) / 100,
      totalSaved: Math.round(totalSaved * 100) / 100,
      overallProgress: Math.round(overallProgress * 10) / 10
    });
  } catch (error) {
    next(error);
  }
};

