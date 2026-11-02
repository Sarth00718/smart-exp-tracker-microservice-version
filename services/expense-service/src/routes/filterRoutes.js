import express from 'express';
import * as filterController from '../controllers/filterController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.get('/', auth, filterController.getFilters);
router.post('/', auth, filterController.createFilter);
router.post('/search', auth, filterController.advancedSearch);
router.get('/quick/:preset', auth, filterController.quickFilter);
router.put('/:id', auth, filterController.updateFilter);
router.delete('/:id', auth, filterController.deleteFilter);

export default router;

