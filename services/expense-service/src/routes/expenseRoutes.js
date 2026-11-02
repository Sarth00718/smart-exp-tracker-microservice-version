import express from 'express';
import * as expenseController from '../controllers/expenseController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, expenseController.getAllExpenses);
router.post('/', auth, expenseController.createExpense);
router.delete('/', auth, expenseController.deleteAllExpenses);
router.get('/filter', auth, expenseController.filterExpenses);
router.get('/categories', auth, expenseController.getCategories);
router.get('/summary', auth, expenseController.getSummary);
router.get('/recent/:limit', auth, expenseController.getRecentExpenses);
router.post('/search', auth, expenseController.searchExpenses);
router.put('/:id', auth, expenseController.updateExpense);
router.delete('/:id', auth, expenseController.deleteExpense);

export default router;

