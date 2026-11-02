import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5008', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.AI_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/set_ai',
  jwtSecret: process.env.JWT_SECRET || 'smart_expense_tracker_jwt_secret_key_prod_2026_at_least_32_characters_long',
  groqApiKey: process.env.GROQ_API_KEY,
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  services: {
    expense: process.env.EXPENSE_SERVICE_URL || 'http://localhost:5003',
    income: process.env.INCOME_SERVICE_URL || 'http://localhost:5004',
    budget: process.env.BUDGET_SERVICE_URL || 'http://localhost:5005',
    goals: process.env.GOALS_SERVICE_URL || 'http://localhost:5006'
  }
};

