import express from 'express';
import multer from 'multer';
import * as receiptController from '../controllers/receiptController.js';
import { authenticate } from '../../../../shared/middleware/authMiddleware.js';
import { config } from '../config/env.js';

const router = express.Router();
const auth = authenticate(config.jwtSecret);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

router.post('/scan', auth, upload.single('receipt'), receiptController.scanMultipartReceipt);
router.post('/scan-base64', auth, receiptController.scanBase64Receipt);

export default router;

