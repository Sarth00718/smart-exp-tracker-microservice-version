import mongoose from 'mongoose';

const userStatsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      index: true
    },
    expenseCount: { type: Number, default: 0 },
    categories: [{ type: String }],
    activeDates: [{ type: String }], // 'YYYY-MM-DD'
    receiptCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('UserStats', userStatsSchema);

