import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import exportRoutes from './routes/exportRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import DashboardSummary from './models/DashboardSummary.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { subscribeToEvents } from '../../../shared/utils/rabbitmq.js';
import { getRedisClient, invalidateCache } from '../../../shared/utils/redis.js';
import { QUEUES, EVENTS } from '../../../shared/constants/events.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'analytics-service';

const app = express();
const redis = getRedisClient(config.redisUrl);

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'analytics-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/analytics', analyticsRoutes);
app.use('/analytics', analyticsRoutes);

app.use('/api/export', exportRoutes);
app.use('/export', exportRoutes);

app.use('/api/reports', reportRoutes);
app.use('/reports', reportRoutes);

app.use(errorHandler);

// Event consumer for cache invalidation & CQRS materialized view updates
const initEventConsumers = async () => {
  await subscribeToEvents(
    QUEUES.ANALYTICS_EVENTS,
    [EVENTS.EXPENSE_CREATED, EVENTS.EXPENSE_DELETED, EVENTS.INCOME_CREATED, EVENTS.INCOME_DELETED],
    async (routingKey, payload) => {
      try {
        const { userId, amount, category } = payload;
        if (!userId) return;

        // Invalidate Redis cache for user
        await invalidateCache(redis, `analytics:*:${userId}*`);

        // Update materialized summary counters
        const delta = (routingKey === EVENTS.EXPENSE_CREATED || routingKey === EVENTS.INCOME_CREATED) ? amount : -amount;
        const countDelta = (routingKey === EVENTS.EXPENSE_CREATED || routingKey === EVENTS.INCOME_CREATED) ? 1 : -1;

        if (routingKey.startsWith('expense.')) {
          await DashboardSummary.findOneAndUpdate(
            { userId },
            {
              $inc: {
                totalExpenses: delta,
                monthExpenses: delta,
                totalExpenseCount: countDelta,
                monthExpenseCount: countDelta,
                [`categoryBreakdown.${category}`]: delta
              },
              $set: { calculatedAt: new Date() }
            },
            { upsert: true }
          );
        } else if (routingKey.startsWith('income.')) {
          await DashboardSummary.findOneAndUpdate(
            { userId },
            {
              $inc: {
                totalIncome: delta,
                monthIncome: delta,
                totalIncomeCount: countDelta,
                monthIncomeCount: countDelta
              },
              $set: { calculatedAt: new Date() }
            },
            { upsert: true }
          );
        }
      } catch (err) {
        logger.error('Error in analytics event consumer', { error: err.message });
      }
    }
  );
};

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Analytics MongoDB database');
  initEventConsumers().catch(() => {});
  app.listen(config.port, () => {
    logger.info(`Analytics Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Analytics MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Analytics Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

