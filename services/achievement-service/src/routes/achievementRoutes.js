import express from 'express';
import * as achievementController from '../controllers/achievementController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, achievementController.getAchievements);

export default router;

