import mongoose from 'mongoose';

const categorySpendingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    monthKey: { type: String, required: true }, // Format: YYYY-MM
    category: { type: String, required: true },
    spent: { type: Number, default: 0 }
  },
  { timestamps: true }
);

categorySpendingSchema.index({ userId: 1, monthKey: 1, category: 1 }, { unique: true });

export default mongoose.model('CategorySpending', categorySpendingSchema);

