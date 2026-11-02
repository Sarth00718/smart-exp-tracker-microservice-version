import express from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/dashboard', auth, analyticsController.getDashboard);
router.get('/heatmap', auth, analyticsController.getHeatmap);
router.get('/patterns', auth, analyticsController.getPatterns);
router.get('/predictions', auth, analyticsController.getPredictions);
router.get('/score', auth, analyticsController.getScore);

export default router;

