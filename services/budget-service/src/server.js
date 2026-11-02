import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import budgetRoutes from './routes/budgetRoutes.js';
import * as budgetController from './controllers/budgetController.js';
import CategorySpending from './models/CategorySpending.js';
import Budget from './models/Budget.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { authenticate } from '../../../shared/middleware/authMiddleware.js';
import { subscribeToEvents, publishEvent } from '../../../shared/utils/rabbitmq.js';
import { QUEUES, EVENTS } from '../../../shared/constants/events.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'budget-service';

const app = express();
const auth = authenticate(config.jwtSecret);

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'budget-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/budgets', budgetRoutes);
app.use('/budgets', budgetRoutes);

app.get('/api/budget-recommendations', auth, budgetController.getBudgetRecommendations);
app.get('/budget-recommendations', auth, budgetController.getBudgetRecommendations);

app.use(errorHandler);

// Background consumer for transactional consistency without cross-database queries
const initEventConsumers = async () => {
  await subscribeToEvents(
    QUEUES.BUDGET_EVENTS,
    [EVENTS.EXPENSE_CREATED, EVENTS.EXPENSE_DELETED],
    async (routingKey, payload) => {
      try {
        const { userId, category, amount, date } = payload;
        const expDate = new Date(date || Date.now());
        const monthKey = `${expDate.getFullYear()}-${String(expDate.getMonth() + 1).padStart(2, '0')}`;
        
        const delta = routingKey === EVENTS.EXPENSE_CREATED ? amount : -amount;

        const record = await CategorySpending.findOneAndUpdate(
          { userId, monthKey, category },
          { $inc: { spent: delta } },
          { upsert: true, new: true }
        );

        // Check if spending exceeded budget
        const budget = await Budget.findOne({ userId, category });
        if (budget && record.spent > budget.monthlyBudget) {
          publishEvent(EVENTS.BUDGET_EXCEEDED, {
            userId,
            category,
            monthlyBudget: budget.monthlyBudget,
            spent: record.spent,
            exceededBy: record.spent - budget.monthlyBudget
          }).catch(() => {});
        }
      } catch (err) {
        logger.error('Error handling expense event in Budget Service', { error: err.message });
      }
    }
  );
};

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Budget MongoDB database');
  initEventConsumers().catch(() => {});
  app.listen(config.port, () => {
    logger.info(`Budget Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Budget MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Budget Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

