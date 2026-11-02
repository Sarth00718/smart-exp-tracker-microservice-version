import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  value: { type: String, required: true },
  label: { type: String, required: true },
  emoji: { type: String, required: true },
  color: {
    bg: { type: String, required: true },
    text: { type: String, required: true }
  }
}, { _id: false });

const userProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      index: true
    },
    email: { type: String, required: true, lowercase: true, trim: true },
    fullName: { type: String, trim: true, default: '' },
    picture: { type: String, default: '' },
    preferences: {
      colorScheme: {
        type: String,
        enum: ['blue', 'green', 'purple', 'orange', 'pink'],
        default: 'blue'
      }
    },
    categories: {
      expense: {
        type: [categorySchema],
        default: () => [
          { value: 'Food', label: '🍔 Food', emoji: '🍔', color: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400' } },
          { value: 'Travel', label: '✈️ Travel', emoji: '✈️', color: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400' } },
          { value: 'Transport', label: '🚗 Transport', emoji: '🚗', color: { bg: 'bg-cyan-100 dark:bg-cyan-900/30', text: 'text-cyan-600 dark:text-cyan-400' } },
          { value: 'Shopping', label: '🛍️ Shopping', emoji: '🛍️', color: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-600 dark:text-pink-400' } },
          { value: 'Bills', label: '🧾 Bills', emoji: '🧾', color: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-600 dark:text-purple-400' } },
          { value: 'Entertainment', label: '🎬 Entertainment', emoji: '🎬', color: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-600 dark:text-indigo-400' } },
          { value: 'Healthcare', label: '🏥 Healthcare', emoji: '🏥', color: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-600 dark:text-red-400' } },
          { value: 'Education', label: '📚 Education', emoji: '📚', color: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-600 dark:text-green-400' } },
          { value: 'Other', label: '📦 Other', emoji: '📦', color: { bg: 'bg-gray-100 dark:bg-slate-700', text: 'text-gray-600 dark:text-slate-400' } }
        ]
      },
      income: {
        type: [categorySchema],
        default: () => [
          { value: 'Salary', label: '💵 Salary', emoji: '💵', color: { bg: 'bg-emerald-100 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400' } },
          { value: 'Freelance', label: '💻 Freelance', emoji: '💻', color: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-600 dark:text-blue-400' } },
          { value: 'Investment', label: '📈 Investment', emoji: '📈', color: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-600 dark:text-purple-400' } },
          { value: 'Business', label: '🏢 Business', emoji: '🏢', color: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-600 dark:text-orange-400' } },
          { value: 'Gift', label: '🎁 Gift', emoji: '🎁', color: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-600 dark:text-pink-400' } },
          { value: 'Bonus', label: '🎉 Bonus', emoji: '🎉', color: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-600 dark:text-yellow-400' } },
          { value: 'Rental', label: '🏠 Rental', emoji: '🏠', color: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-600 dark:text-indigo-400' } },
          { value: 'Other', label: '📦 Other', emoji: '📦', color: { bg: 'bg-gray-100 dark:bg-slate-700', text: 'text-gray-600 dark:text-slate-400' } }
        ]
      }
    }
  },
  { timestamps: true }
);

export default mongoose.model('UserProfile', userProfileSchema);

