import Tesseract from 'tesseract.js';
import { parseReceiptText } from '../utils/ocr.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

export const scanMultipartReceipt = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const { categoryHint } = req.body;

    const { data: { text } } = await Tesseract.recognize(
      req.file.buffer,
      'eng'
    );

    const extractedData = parseReceiptText(text, categoryHint);

    publishEvent(EVENTS.RECEIPT_PROCESSED, {
      userId: req.userId ? req.userId.toString() : null,
      merchant: extractedData?.merchant,
      amount: extractedData?.amount,
      date: extractedData?.date
    }).catch(() => { });

    res.json({
      success: true,
      extractedText: text,
      parsedData: extractedData
    });
  } catch (error) {
    next(error);
  }
};

export const scanBase64Receipt = async (req, res, next) => {
  try {
    const { imageBase64, categoryHint } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const { data: { text } } = await Tesseract.recognize(
      buffer,
      'eng'
    );

    const extractedData = parseReceiptText(text, categoryHint);

    publishEvent(EVENTS.RECEIPT_PROCESSED, {
      userId: req.userId ? req.userId.toString() : null,
      merchant: extractedData?.merchant,
      amount: extractedData?.amount,
      date: extractedData?.date
    }).catch(() => { });

    res.json({
      success: true,
      extractedText: text,
      parsedData: extractedData
    });
  } catch (error) {
    next(error);
  }
};

