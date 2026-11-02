import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const categorySchema = new mongoose.Schema({
  value: { type: String, required: true },
  label: { type: String, required: true },
  emoji: { type: String, required: true },
  color: {
    bg: { type: String, required: true },
    text: { type: String, required: true }
  }
}, { _id: false });

const authUserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    password: {
      type: String,
      select: false,
      required: function () {
        return this.authProvider === 'local' || (!this.authProvider && !this.firebaseUid);
      }
    },
    firebaseUid: { type: String, index: { unique: true, sparse: true } },
    authProvider: {
      type: String,
      enum: ['local', 'firebase', 'both'],
      default: 'local'
    },
    fullName: { type: String, trim: true, default: '' },
    picture: { type: String },
    lastLogin: { type: Date, default: Date.now },
    preferences: {
      colorScheme: {
        type: String,
        enum: ['blue', 'green', 'purple', 'orange', 'pink'],
        default: 'blue'
      }
    },
    biometricCredentials: [
      {
        credentialId: String,
        publicKey: String,
        counter: Number,
        createdAt: { type: Date, default: Date.now }
      }
    ],
    sessions: [
      {
        sessionId: String,
        userAgent: String,
        ip: String,
        createdAt: { type: Date, default: Date.now },
        lastActive: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

authUserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

authUserSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

authUserSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export default mongoose.model('AuthUser', authUserSchema);

