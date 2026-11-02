import express from 'express';
import * as incomeController from '../controllers/incomeController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, incomeController.getAllIncome);
router.post('/', auth, incomeController.createIncome);
router.get('/sources', auth, incomeController.getSources);
router.get('/summary', auth, incomeController.getSummary);
router.put('/:id', auth, incomeController.updateIncome);
router.delete('/:id', auth, incomeController.deleteIncome);

export default router;

