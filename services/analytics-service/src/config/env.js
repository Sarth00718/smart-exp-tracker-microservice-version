import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5007', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.ANALYTICS_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/set_analytics',
  jwtSecret: process.env.JWT_SECRET || 'smart_expense_tracker_jwt_secret_key_prod_2026_at_least_32_characters_long',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
  services: {
    expense: process.env.EXPENSE_SERVICE_URL || 'http://localhost:5003',
    income: process.env.INCOME_SERVICE_URL || 'http://localhost:5004',
    budget: process.env.BUDGET_SERVICE_URL || 'http://localhost:5005',
    goals: process.env.GOALS_SERVICE_URL || 'http://localhost:5006',
    achievement: process.env.ACHIEVEMENT_SERVICE_URL || 'http://localhost:5010'
  }
};

