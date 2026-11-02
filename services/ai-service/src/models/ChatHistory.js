import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  apiUsed: {
    type: String,
    enum: ['groq', 'fallback', 'rule-based'],
    default: 'fallback'
  }
});

const chatHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },
    conversationId: { type: String, required: true, index: true },
    title: { type: String, default: 'New Conversation' },
    messages: [messageSchema],
    lastMessageAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

chatHistorySchema.index({ userId: 1, lastMessageAt: -1 });
chatHistorySchema.index({ userId: 1, conversationId: 1 });

chatHistorySchema.pre('save', function (next) {
  if (this.messages && this.messages.length > 0) {
    this.lastMessageAt = this.messages[this.messages.length - 1].timestamp;
  }
  next();
});

export default mongoose.model('ChatHistory', chatHistorySchema);

