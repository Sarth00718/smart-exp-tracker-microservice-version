import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import receiptRoutes from './routes/receiptRoutes.js';
import { errorHandler } from '../../../shared/middleware/errorHandler.js';
import { requestLogger } from '../../../shared/middleware/requestLogger.js';
import { logger } from '../../../shared/utils/logger.js';

process.env.SERVICE_NAME = 'receipt-service';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

app.get('/health', (req, res) => {
  res.json({
    service: 'receipt-service',
    status: 'healthy',
    ocrEngine: 'Tesseract.js',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api/receipts', receiptRoutes);
app.use('/receipts', receiptRoutes);

app.use(errorHandler);

app.listen(config.port, () => {
  logger.info(`Receipt/OCR Service running on port ${config.port}`);
});

export default app;

