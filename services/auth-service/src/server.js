import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import biometricRoutes from './routes/biometricRoutes.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'auth-service';

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    service: 'auth-service',
    status: dbStatus === 'connected' ? 'healthy' : 'degraded',
    database: dbStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Mount routes (supporting both direct and /api prefixed routes from Gateway)
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes);

app.use('/api/biometric', biometricRoutes);
app.use('/biometric', biometricRoutes);

app.use(errorHandler);

// Database connection & Server Startup
mongoose.connect(config.mongoUri, {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000
}).then(() => {
  logger.info('Connected to Auth MongoDB database');
  app.listen(config.port, () => {
    logger.info(`Auth Service running on port ${config.port}`);
  });
}).catch((err) => {
  logger.error('Failed to connect to Auth MongoDB database', { error: err.message });
  // Start server anyway to allow health probes to report degraded status
  app.listen(config.port, () => {
    logger.info(`Auth Service started with degraded DB on port ${config.port}`);
  });
});

export default app;

