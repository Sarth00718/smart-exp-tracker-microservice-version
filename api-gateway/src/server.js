import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import crypto from 'crypto';
import { createProxyMiddleware, fixRequestBody } from 'http-proxy-middleware';

import { config } from './config/env.js';
import healthRoutes from './routes/health.js';
import { authVerify } from './middleware/authVerify.js';
import { globalLimiter, authLimiter, heavyLimiter } from './middleware/rateLimiter.js';

const app = express();

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Compression
app.use(compression());

// CORS configuration
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (config.allowedOrigins.includes(origin)) return callback(null, true);
    if (origin.startsWith('http://localhost') || origin.endsWith('.vercel.app')) return callback(null, true);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id', 'x-user-id']
}));

// Request correlation ID and logger
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('x-request-id', requestId);
  next();
});

// Global Rate Limiting
app.use(globalLimiter);

// Health routes (unauthenticated)
app.use('/health', healthRoutes);
app.use('/api/health', healthRoutes);

// Root route
app.get('/', (_req, res) => {
  res.json({
    message: 'Smart Expense Tracker Microservices API Gateway',
    version: '3.0.0',
    status: 'running',
    architecture: 'Microservices with Redis, RabbitMQ & MongoDB Atlas'
  });
});

// JWT Verification and Header Enrichment
app.use(authVerify);

// Proxy helper
const makeProxy = (target, pathRewrite = {}) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    timeout: 30000,
    proxyTimeout: 30000,
    onProxyReq: (proxyReq, req, res) => {
      // Forward user context headers if set
      if (req.userId) proxyReq.setHeader('x-user-id', req.userId);
      if (req.userEmail) proxyReq.setHeader('x-user-email', req.userEmail);
      if (req.headers['x-request-id']) proxyReq.setHeader('x-request-id', req.headers['x-request-id']);
      fixRequestBody(proxyReq, req);
    },
    onError: (err, req, res) => {
      console.error(`[API Gateway Proxy Error] ${req.method} ${req.url} -> ${target}: ${err.message}`);
      res.status(502).json({
        success: false,
        error: 'Bad Gateway: Microservice unreachable or timed out',
        target
      });
    }
  });
};

// Route Mapping to Microservices
// 1. Auth & Biometric
app.use('/api/auth', authLimiter, makeProxy(config.services.auth));
app.use('/api/biometric', authLimiter, makeProxy(config.services.auth));

// 2. User Service
app.use('/api/users', makeProxy(config.services.user));

// 3. Expense Service (Expenses, Saved Filters, Voice Parsing)
app.use('/api/expenses', makeProxy(config.services.expense));
app.use('/api/filters', makeProxy(config.services.expense));
app.use('/api/voice', makeProxy(config.services.expense));

// 4. Income Service
app.use('/api/income', makeProxy(config.services.income));

// 5. Budget Service
app.use('/api/budgets', makeProxy(config.services.budget));
app.use('/api/budget-recommendations', makeProxy(config.services.budget));

// 6. Financial Goals Service
app.use('/api/goals', makeProxy(config.services.goals));

// 7. Analytics Service (Dashboard, Reports, Exports)
app.use('/api/analytics', makeProxy(config.services.analytics));
app.use('/api/reports', makeProxy(config.services.analytics));
app.use('/api/export', makeProxy(config.services.analytics));

// 8. AI Assistant Service
app.use('/api/ai', heavyLimiter, makeProxy(config.services.ai));

// 9. Receipt / OCR Service
app.use('/api/receipts', heavyLimiter, makeProxy(config.services.receipt));

// 10. Achievement Service
app.use('/api/achievements', makeProxy(config.services.achievement));

// 11. Notification Service
app.use('/api/notifications', makeProxy(config.services.notification));

// 404 Fallback
app.use((req, res) => {
  res.status(404).json({ error: `Route not found on API Gateway: ${req.method} ${req.originalUrl}` });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('[API Gateway Unhandled Error]', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal API Gateway Error'
  });
});

const PORT = config.port;
const server = app.listen(PORT, () => {
  console.log(`🚀 API Gateway active on port ${PORT}`);
  console.log(`🌍 Mode: ${config.nodeEnv}`);
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 70000;

export default app;

