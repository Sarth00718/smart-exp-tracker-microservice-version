import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import Redis from 'ioredis';
import { config } from '../config/env.js';

let redisClient = null;
try {
  redisClient = new Redis(config.redisUrl, {
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    lazyConnect: true
  });
  redisClient.connect().catch(() => {
    // Fail silently, fallback to memory
    redisClient = null;
  });
} catch (e) {
  redisClient = null;
}

const createLimiter = (windowMs, max, message) => {
  const options = {
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
    skip: (req) => req.path.startsWith('/health') || req.method === 'OPTIONS'
  };

  if (redisClient && redisClient.status === 'ready') {
    options.store = new RedisStore({
      sendCommand: (...args) => redisClient.call(...args)
    });
  }

  return rateLimit(options);
};

// Global rate limiter: 1000 requests per 15 minutes per IP
export const globalLimiter = createLimiter(
  15 * 60 * 1000,
  1000,
  'Too many requests from this IP, please try again after 15 minutes'
);

// Auth rate limiter: 30 requests per 15 minutes
export const authLimiter = createLimiter(
  15 * 60 * 1000,
  30,
  'Too many authentication attempts, please try again after 15 minutes'
);

// AI & OCR rate limiter: 20 requests per minute
export const heavyLimiter = createLimiter(
  60 * 1000,
  20,
  'Rate limit exceeded for compute-heavy operations. Please slow down.'
);

