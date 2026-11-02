import express from 'express';
import * as exportController from '../controllers/exportController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/pdf', auth, exportController.generatePdfReport);

export default router;

