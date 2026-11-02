import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import expenseRoutes from './routes/expenseRoutes.js';
import filterRoutes from './routes/filterRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'expense-service';

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'expense-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/expenses', expenseRoutes);
app.use('/expenses', expenseRoutes);

app.use('/api/filters', filterRoutes);
app.use('/filters', filterRoutes);

app.use('/api/voice', voiceRoutes);
app.use('/voice', voiceRoutes);

app.use(errorHandler);

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Expense MongoDB database');
  app.listen(config.port, () => {
    logger.info(`Expense Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Expense MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Expense Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

