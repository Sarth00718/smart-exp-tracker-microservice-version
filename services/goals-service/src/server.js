import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import goalRoutes from './routes/goalRoutes.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'goals-service';

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'goals-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/goals', goalRoutes);
app.use('/goals', goalRoutes);

app.use(errorHandler);

mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Goals MongoDB database');
  app.listen(config.port, () => {
    logger.info(`Goals Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Goals MongoDB database', { error: err.message });
  app.listen(config.port, () => {
    logger.info(`Goals Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

