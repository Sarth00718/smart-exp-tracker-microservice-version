import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'smart_expense_tracker_jwt_secret_key_prod_2026_at_least_32_characters_long',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(','),
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    user: process.env.USER_SERVICE_URL || 'http://localhost:5002',
    expense: process.env.EXPENSE_SERVICE_URL || 'http://localhost:5003',
    income: process.env.INCOME_SERVICE_URL || 'http://localhost:5004',
    budget: process.env.BUDGET_SERVICE_URL || 'http://localhost:5005',
    goals: process.env.GOALS_SERVICE_URL || 'http://localhost:5006',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:5007',
    ai: process.env.AI_SERVICE_URL || 'http://localhost:5008',
    receipt: process.env.RECEIPT_SERVICE_URL || 'http://localhost:5009',
    achievement: process.env.ACHIEVEMENT_SERVICE_URL || 'http://localhost:5010',
    notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5011'
  }
};

