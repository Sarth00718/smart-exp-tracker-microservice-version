import express from 'express';
import * as aiController from '../controllers/aiController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.post('/chat', auth, aiController.chat);
router.get('/suggestions', auth, aiController.getSuggestions);
router.get('/conversations', auth, aiController.listConversations);
router.post('/conversations/new', auth, aiController.createConversation);
router.get('/conversations/:conversationId', auth, aiController.getConversation);
router.delete('/conversations/:conversationId', auth, aiController.deleteConversation);

export default router;

