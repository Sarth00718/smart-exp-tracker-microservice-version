import express from 'express';
import * as exportController from '../controllers/exportController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/expenses', auth, exportController.exportExpenses);
router.get('/income', auth, exportController.exportIncome);
router.get('/all', auth, exportController.exportAllJson);
router.get('/all-csv', auth, exportController.exportAllCsv);
router.get('/comprehensive-pdf', auth, exportController.generatePdfReport);

export default router;

