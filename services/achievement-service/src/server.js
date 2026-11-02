import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import achievementRoutes from './routes/achievementRoutes.js';
import { awardBadge } from './controllers/achievementController.js';
import UserStats from './models/UserStats.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { subscribeToEvents } from '../../../shared/utils/rabbitmq.js';
import { QUEUES, EVENTS } from '../../../shared/constants/events.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'achievement-service';

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'achievement-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/achievements', achievementRoutes);
app.use('/achievements', achievementRoutes);

app.use(errorHandler);

// Event-driven achievement evaluator
const initEventConsumers = async () => {
  await subscribeToEvents(
    QUEUES.ACHIEVEMENT_EVENTS,
    [EVENTS.EXPENSE_CREATED, EVENTS.GOAL_COMPLETED, EVENTS.RECEIPT_PROCESSED],
    async (routingKey, payload) => {
      try {
        const { userId, category, date } = payload;
        if (!userId) return;

        if (routingKey === EVENTS.EXPENSE_CREATED) {
          const dateStr = date ? new Date(date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

          const stats = await UserStats.findOneAndUpdate(
            { userId },
            {
              $inc: { expenseCount: 1 },
              $addToSet: { categories: category, activeDates: dateStr }
            },
            { upsert: true, new: true }
          );

          // 1. First expense
          if (stats.expenseCount >= 1) {
            await awardBadge(userId, 'first_expense', 'milestone');
          }
          // 2. 50+ expenses
          if (stats.expenseCount >= 50) {
            await awardBadge(userId, 'expense_master', 'milestone');
          }
          // 3. 5+ categories
          if (stats.categories.length >= 5) {
            await awardBadge(userId, 'category_explorer', 'milestone');
          }
          // 4. 7-day streak
          if (stats.activeDates.length >= 7) {
            await awardBadge(userId, 'tracking_streak_7', 'streak');
          }
        }

        if (routingKey === EVENTS.GOAL_COMPLETED) {
          await awardBadge(userId, 'goal_achiever', 'milestone');
        }

        if (routingKey === EVENTS.RECEIPT_PROCESSED) {
          const stats = await UserStats.findOneAndUpdate(
            { userId },
            { $inc: { receiptCount: 1 } },
            { upsert: true, new: true }
          );
          if (stats.receiptCount >= 5) {
            await awardBadge(userId, 'receipt_pro', 'milestone');
          }
        }
      } catch (err) {
        logger.error('Error in achievement event consumer', { error: err.message });
      }
    }
  );
};

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Achievement MongoDB database');
  initEventConsumers().catch(() => {});
  app.listen(config.port, () => {
    logger.info(`Achievement Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Achievement MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Achievement Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

