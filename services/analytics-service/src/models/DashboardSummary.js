import mongoose from 'mongoose';

const dashboardSummarySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      index: true
    },
    totalExpenses: { type: Number, default: 0 },
    totalIncome: { type: Number, default: 0 },
    monthExpenses: { type: Number, default: 0 },
    monthIncome: { type: Number, default: 0 },
    totalExpenseCount: { type: Number, default: 0 },
    totalIncomeCount: { type: Number, default: 0 },
    monthExpenseCount: { type: Number, default: 0 },
    monthIncomeCount: { type: Number, default: 0 },
    recentExpenseCount: { type: Number, default: 0 },
    recentIncomeCount: { type: Number, default: 0 },
    categoryBreakdown: { type: Map, of: Number, default: {} },
    topCategories: [
      {
        category: String,
        total: Number,
        percentage: Number
      }
    ],
    categoryCount: { type: Number, default: 0 },
    budgetCount: { type: Number, default: 0 },
    goalsCount: { type: Number, default: 0 },
    achievementsCount: { type: Number, default: 0 },
    calculatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export default mongoose.model('DashboardSummary', dashboardSummarySchema);

