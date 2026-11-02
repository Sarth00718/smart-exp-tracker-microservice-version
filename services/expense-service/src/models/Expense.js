import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    date: { type: Date, required: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ['Food', 'Travel', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Healthcare', 'Education', 'Other'],
      index: true
    },
    amount: { type: Number, required: true, min: 0 },
    description: { type: String, trim: true, default: '' },
    isRecurring: { type: Boolean, default: false },
    receiptImage: { type: String },
    paymentMode: {
      type: String,
      enum: ['Cash', 'Card', 'UPI', 'Net Banking', 'Wallet', 'Other'],
      default: 'Cash'
    },
    tags: [{ type: String, trim: true }]
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ userId: 1, category: 1 });
expenseSchema.index({ userId: 1, amount: 1 });
expenseSchema.index(
  { description: 'text', tags: 'text' },
  { weights: { description: 10, tags: 5 }, name: 'expense_text_search' }
);

export default mongoose.model('Expense', expenseSchema);

