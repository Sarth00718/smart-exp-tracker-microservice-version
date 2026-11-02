import authService from '../services/authService.js';
import AuthUser from '../models/AuthUser.js';

export const register = async (req, res, next) => {
  try {
    const { email, password, fullName } = req.body;
    const result = await authService.register(email, password, fullName);
    res.status(201).json({ success: true, message: 'Registration successful', data: result });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);
    res.json({ success: true, message: 'Login successful', data: result });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await AuthUser.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ success: true, data: { user: authService.sanitizeUser(user) } });
  } catch (error) {
    next(error);
  }
};

export const firebaseSync = async (req, res, next) => {
  try {
    const { uid, email, fullName, picture } = req.body;
    const result = await authService.syncFirebaseUser(uid, email, fullName, picture);
    const statusCode = result.message.includes('created') ? 201 : 200;
    res.status(statusCode).json({
      success: true,
      message: result.message,
      data: { token: result.token, user: result.user }
    });
  } catch (error) {
    next(error);
  }
};

export const linkFirebase = async (req, res, next) => {
  try {
    const { firebaseUid } = req.body;
    const result = await authService.linkFirebaseToUser(req.userId, firebaseUid);
    res.json({ success: true, message: result.message, data: { user: result.user } });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changePassword(req.userId, currentPassword, newPassword);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req, res, next) => {
  try {
    const user = await AuthUser.findById(req.userId);
    res.json({ sessions: user?.sessions || [] });
  } catch (error) {
    next(error);
  }
};

export const revokeSession = async (req, res, next) => {
  try {
    await AuthUser.findByIdAndUpdate(req.userId, {
      $pull: { sessions: { sessionId: req.params.sessionId } }
    });
    res.json({ success: true, message: 'Session revoked successfully' });
  } catch (error) {
    next(error);
  }
};

