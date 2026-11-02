import express from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', auth, authController.getMe);
router.post('/firebase-sync', authController.firebaseSync);
router.post('/link-firebase', auth, authController.linkFirebase);

// Password & Sessions (called through gateway or auth routes)
router.put('/change-password', auth, authController.changePassword);
router.get('/sessions', auth, authController.getSessions);
router.delete('/sessions/:sessionId', auth, authController.revokeSession);

export default router;

