import express from 'express';
import * as budgetController from '../controllers/budgetController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, budgetController.getAllBudgets);
router.post('/', auth, budgetController.createBudget);
router.delete('/:category', auth, budgetController.deleteBudget);

export default router;

