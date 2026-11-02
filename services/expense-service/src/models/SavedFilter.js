import mongoose from 'mongoose';

const savedFilterSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true },
    filters: {
      dateRange: {
        start: { type: Date },
        end: { type: Date }
      },
      amountRange: {
        min: { type: Number },
        max: { type: Number }
      },
      categories: [{ type: String }],
      paymentModes: [{ type: String }],
      tags: [{ type: String }],
      searchText: { type: String }
    },
    isDefault: { type: Boolean, default: false }
  },
  { timestamps: true }
);

savedFilterSchema.index({ userId: 1, isDefault: 1 });

export default mongoose.model('SavedFilter', savedFilterSchema);

