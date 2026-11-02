import express from 'express';
import * as voiceController from '../controllers/voiceController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.post('/parse', auth, voiceController.parseVoice);
router.post('/expense', auth, voiceController.createVoiceExpense);

export default router;

