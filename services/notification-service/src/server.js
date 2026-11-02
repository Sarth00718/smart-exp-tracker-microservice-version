import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import notificationRoutes from './routes/notificationRoutes.js';
import Notification from './models/Notification.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { subscribeToEvents } from '../../../shared/utils/rabbitmq.js';
import { QUEUES, EVENTS } from '../../../shared/constants/events.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'notification-service';

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'notification-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/notifications', notificationRoutes);
app.use('/notifications', notificationRoutes);

app.use(errorHandler);

const initEventConsumers = async () => {
  await subscribeToEvents(
    QUEUES.NOTIFICATION_EVENTS,
    [EVENTS.BUDGET_EXCEEDED, EVENTS.GOAL_COMPLETED, EVENTS.ACHIEVEMENT_UNLOCKED],
    async (routingKey, payload) => {
      try {
        const { userId } = payload;
        if (!userId) return;

        let title = 'Notification';
        let message = '';
        let type = 'system';

        if (routingKey === EVENTS.BUDGET_EXCEEDED) {
          title = 'Budget Alert';
          message = `You have exceeded your ${payload.category} budget by $${payload.exceededBy}.`;
          type = 'budget_alert';
        } else if (routingKey === EVENTS.GOAL_COMPLETED) {
          title = 'Goal Completed!';
          message = `Congratulations! You reached your savings goal "${payload.name}" ($${payload.targetAmount}).`;
          type = 'goal_reached';
        } else if (routingKey === EVENTS.ACHIEVEMENT_UNLOCKED) {
          title = 'Achievement Unlocked!';
          message = `You earned the "${payload.badgeName.replace(/_/g, ' ')}" badge!`;
          type = 'achievement_unlocked';
        }

        await Notification.create({
          userId,
          title,
          message,
          type,
          metadata: payload
        });

        logger.info('Created notification for user', { userId, type, title });
      } catch (err) {
        logger.error('Error handling notification event', { error: err.message });
      }
    }
  );
};

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Notification MongoDB database');
  initEventConsumers().catch(() => { });
  app.listen(config.port, () => {
    logger.info(`Notification Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Notification MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Notification Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

