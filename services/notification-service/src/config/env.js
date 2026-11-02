import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5011', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.NOTIFICATION_MONGODB_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/set_notifications',
  jwtSecret: process.env.JWT_SECRET || 'smart_expense_tracker_jwt_secret_key_prod_2026_at_least_32_characters_long',
  rabbitmqUrl: process.env.RABBITMQ_URL || 'amqp://localhost:5672'
};

