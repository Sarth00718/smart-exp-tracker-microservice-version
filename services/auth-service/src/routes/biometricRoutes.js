import express from 'express';
import * as biometricController from '../controllers/biometricController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

router.post('/register', auth, biometricController.registerBiometric);
router.post('/authenticate', biometricController.authenticateBiometric);
router.get('/credentials', auth, biometricController.listBiometrics);
router.delete('/credentials/:credentialId', auth, biometricController.deleteBiometric);

export default router;

