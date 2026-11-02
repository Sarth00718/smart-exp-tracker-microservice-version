import express from 'express';
import * as goalController from '../controllers/goalController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, goalController.getAllGoals);
router.post('/', auth, goalController.createGoal);
router.get('/stats', auth, goalController.getGoalStats);
router.put('/:id', auth, goalController.updateGoal);
router.delete('/:id', auth, goalController.deleteGoal);

export default router;

