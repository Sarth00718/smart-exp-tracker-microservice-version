import jwt from 'jsonwebtoken';
import AuthUser from '../models/AuthUser.js';
import { config } from '../config/env.js';
import { publishEvent } from '../../../../shared/utils/rabbitmq.js';
import { EVENTS } from '../../../../shared/constants/events.js';

class AuthService {
  generateToken(userId, email = '') {
    return jwt.sign({ userId, email }, config.jwtSecret, { expiresIn: config.jwtExpiry });
  }

  validateEmail(email) {
    const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!regex.test(email) || email.includes('..') || email.startsWith('.') || email.endsWith('.')) {
      throw new Error('Invalid email format');
    }
  }

  validatePassword(password) {
    if (password.length < 8) throw new Error('Password must be at least 8 characters');
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      throw new Error('Password must contain uppercase, lowercase, number, and special character');
    }
  }

  sanitizeUser(user) {
    const obj = user.toObject ? user.toObject() : { ...user };
    delete obj.password;
    delete obj.biometricCredentials;
    delete obj.sessions;
    return obj;
  }

  async register(email, password, fullName) {
    if (!email || !password) throw new Error('Email and password are required');
    if (!fullName || fullName.trim() === '') throw new Error('Full name is required');

    this.validateEmail(email);
    this.validatePassword(password);

    const existing = await AuthUser.findOne({ email: email.toLowerCase() });
    if (existing) {
      const err = new Error('User already exists with this email');
      err.statusCode = 409;
      throw err;
    }

    const user = await AuthUser.create({
      email: email.toLowerCase(),
      password,
      fullName: fullName.trim()
    });

    const token = this.generateToken(user._id, user.email);

    // Asynchronously publish domain event
    publishEvent(EVENTS.USER_REGISTERED, {
      userId: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
      createdAt: user.createdAt
    }).catch(() => {});

    return { token, user: this.sanitizeUser(user) };
  }

  async login(email, password) {
    if (!email || !password) throw new Error('Email and password are required');

    const user = await AuthUser.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const err = new Error('Invalid credentials');
      err.statusCode = 401;
      throw err;
    }

    AuthUser.findByIdAndUpdate(user._id, { lastLogin: new Date() }).exec().catch(() => {});

    const token = this.generateToken(user._id, user.email);
    return { token, user: this.sanitizeUser(user) };
  }

  async syncFirebaseUser(uid, email, fullName, picture) {
    if (!uid || !email) throw new Error('Firebase UID and email are required');

    let user = await AuthUser.findOne({ firebaseUid: uid });
    if (user) {
      if (picture && !user.picture) {
        user.picture = picture;
        await user.save({ validateBeforeSave: false });
      }
      await AuthUser.findByIdAndUpdate(user._id, { lastLogin: new Date() });
      return {
        token: this.generateToken(user._id, user.email),
        user: this.sanitizeUser(user),
        message: 'Firebase user synced successfully'
      };
    }

    user = await AuthUser.findOne({ email: email.toLowerCase() });
    if (user) {
      user.firebaseUid = uid;
      user.authProvider = 'both';
      if (picture && !user.picture) user.picture = picture;
      await user.save({ validateBeforeSave: false });
      await AuthUser.findByIdAndUpdate(user._id, { lastLogin: new Date() });
      return {
        token: this.generateToken(user._id, user.email),
        user: this.sanitizeUser(user),
        message: 'Existing user linked to Firebase'
      };
    }

    user = await AuthUser.create({
      email: email.toLowerCase(),
      fullName: fullName || email.split('@')[0],
      firebaseUid: uid,
      authProvider: 'firebase',
      picture
    });

    publishEvent(EVENTS.USER_REGISTERED, {
      userId: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
      createdAt: user.createdAt
    }).catch(() => {});

    return {
      token: this.generateToken(user._id, user.email),
      user: this.sanitizeUser(user),
      message: 'New Firebase user created'
    };
  }

  async linkFirebaseToUser(userId, firebaseUid) {
    if (!firebaseUid) throw new Error('Firebase UID is required');

    const existing = await AuthUser.findOne({ firebaseUid });
    if (existing && existing._id.toString() !== userId.toString()) {
      const err = new Error('Firebase account already linked to another user');
      err.statusCode = 409;
      throw err;
    }

    const user = await AuthUser.findById(userId);
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    user.firebaseUid = firebaseUid;
    user.authProvider = 'both';
    await user.save({ validateBeforeSave: false });
    return { user: this.sanitizeUser(user), message: 'Firebase account linked successfully' };
  }

  async changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Current password and new password are required');
    }
    this.validatePassword(newPassword);

    const user = await AuthUser.findById(userId).select('+password');
    if (!user) {
      const err = new Error('User not found');
      err.statusCode = 404;
      throw err;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      const err = new Error('Current password does not match');
      err.statusCode = 400;
      throw err;
    }

    user.password = newPassword;
    await user.save();
    return { message: 'Password updated successfully' };
  }
}

export default new AuthService();

