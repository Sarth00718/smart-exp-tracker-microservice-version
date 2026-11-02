import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

// Public endpoints that do not require authentication
const PUBLIC_PATHS = [
  '/api/auth/register',
  '/api/auth/login',
  '/api/auth/firebase-sync',
  '/api/biometric/authenticate',
  '/health',
  '/api/health',
  '/api/health/ping',
  '/'
];

export const authVerify = (req, res, next) => {
  // Allow OPTIONS pre-flight
  if (req.method === 'OPTIONS') return next();

  // Allow public routes
  const isPublic = PUBLIC_PATHS.some(path => req.path === path || req.path.startsWith('/health'));
  
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    if (isPublic) return next();
    return res.status(401).json({ error: 'No authentication token, access denied' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.userId = decoded.userId || decoded.id;
    req.userEmail = decoded.email || '';
    
    // Inject headers for downstream microservices
    req.headers['x-user-id'] = req.userId;
    req.headers['x-user-email'] = req.userEmail;

    return next();
  } catch (err) {
    if (isPublic) return next();
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

