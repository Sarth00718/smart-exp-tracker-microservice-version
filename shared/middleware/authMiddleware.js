import jwt from 'jsonwebtoken';
import { AuthenticationError } from '../utils/errors.js';

export const authenticate = (jwtSecret = process.env.JWT_SECRET) => {
  return (req, res, next) => {
    try {
      // 1. Check for Gateway pre-authenticated headers
      const gatewayUserId = req.headers['x-user-id'];
      if (gatewayUserId) {
        req.userId = gatewayUserId;
        req.user = {
          _id: gatewayUserId,
          id: gatewayUserId,
          email: req.headers['x-user-email'] || ''
        };
        return next();
      }

      // 2. Fall back to direct JWT Bearer token verification
      const authHeader = req.headers['authorization'];
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'No authentication token, access denied' });
      }

      const token = authHeader.split(' ')[1];
      if (!token) {
        return res.status(401).json({ error: 'No authentication token, access denied' });
      }

      if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured on this service');
      }

      const decoded = jwt.verify(token, jwtSecret);
      req.userId = decoded.userId || decoded.id;
      req.user = {
        _id: req.userId,
        id: req.userId,
        email: decoded.email || ''
      };
      return next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired' });
      }
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
};

