import Redis from 'ioredis';
import { logger } from './logger.js';

let redisClient = null;

export const getRedisClient = (redisUrl = process.env.REDIS_URL || 'redis://localhost:6379') => {
  if (redisClient) return redisClient;

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        const delay = Math.min(times * 200, 2000);
        return delay;
      },
      lazyConnect: true
    });

    redisClient.on('connect', () => {
      logger.info('Connected to Redis');
    });

    redisClient.on('error', (err) => {
      logger.warn('Redis connection warning:', { message: err.message });
    });

    redisClient.connect().catch(err => {
      logger.warn('Initial Redis connection failed, running with in-memory fallback', { message: err.message });
    });

    return redisClient;
  } catch (error) {
    logger.warn('Redis initialization failed:', { message: error.message });
    return null;
  }
};

/**
 * Cache Aside helper with automatic fallback if Redis is unavailable
 */
export const getCachedOrFetch = async (redis, key, fetchFn, ttlSeconds = 60) => {
  if (!redis || redis.status !== 'ready') {
    return await fetchFn();
  }

  try {
    const cached = await redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }

    const data = await fetchFn();
    if (data !== undefined && data !== null) {
      await redis.setex(key, ttlSeconds, JSON.stringify(data));
    }
    return data;
  } catch (err) {
    logger.warn('Cache error, falling back to direct fetch', { key, error: err.message });
    return await fetchFn();
  }
};

export const invalidateCache = async (redis, pattern) => {
  if (!redis || redis.status !== 'ready') return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
      logger.debug('Invalidated cache keys', { count: keys.length, pattern });
    }
  } catch (err) {
    logger.warn('Cache invalidation error', { pattern, error: err.message });
  }
};

