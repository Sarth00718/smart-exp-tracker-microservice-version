import express from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, notificationController.getNotifications);
router.patch('/:id/read', auth, notificationController.markAsRead);
router.post('/mark-all-read', auth, notificationController.markAllAsRead);

export default router;

