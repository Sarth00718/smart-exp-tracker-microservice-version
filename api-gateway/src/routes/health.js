import express from 'express';
import { config } from '../config/env.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const serviceStatuses = {};
  
  // Asynchronously probe all downstream services with a 1.5s timeout
  await Promise.all(
    Object.entries(config.services).map(async ([name, url]) => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);
        const resp = await fetch(`${url}/health`, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        serviceStatuses[name] = resp.ok ? 'healthy' : 'degraded';
      } catch (err) {
        serviceStatuses[name] = 'offline';
      }
    })
  );

  const isHealthy = Object.values(serviceStatuses).some(s => s === 'healthy');

  res.status(isHealthy ? 200 : 503).json({
    gateway: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    services: serviceStatuses
  });
});

router.get('/ping', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;

