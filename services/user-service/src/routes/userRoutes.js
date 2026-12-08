import express from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/profile', auth, userController.getProfile);
router.get('/profile/stats', auth, userController.getProfileStats);
router.put('/profile', auth, userController.updateProfile);
router.get('/preferences', auth, userController.getPreferences);
router.patch('/preferences', auth, userController.updatePreferences);
router.get('/categories', auth, userController.getCategories);
router.put('/categories', auth, userController.updateCategories);

export default router;

