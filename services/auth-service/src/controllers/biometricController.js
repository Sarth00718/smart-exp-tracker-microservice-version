import AuthUser from '../models/AuthUser.js';
import authService from '../services/authService.js';

export const registerBiometric = async (req, res, next) => {
  try {
    const { credentialId, publicKey, counter } = req.body;
    if (!credentialId || !publicKey) {
      return res.status(400).json({ error: 'Credential ID and public key required' });
    }

    const user = await AuthUser.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!user.biometricCredentials) user.biometricCredentials = [];

    const existingCred = user.biometricCredentials.find(c => c.credentialId === credentialId);
    if (existingCred) {
      return res.status(400).json({ error: 'Credential already registered' });
    }

    user.biometricCredentials.push({
      credentialId,
      publicKey,
      counter: counter || 0,
      createdAt: new Date()
    });

    await user.save();
    res.json({
      message: 'Biometric authentication registered successfully',
      credentialId
    });
  } catch (error) {
    next(error);
  }
};

export const authenticateBiometric = async (req, res, next) => {
  try {
    const { email, credentialId } = req.body;
    if (!email || !credentialId) {
      return res.status(400).json({ error: 'Email and credentialId are required' });
    }

    const user = await AuthUser.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Authentication failed' });

    const cred = user.biometricCredentials?.find(c => c.credentialId === credentialId);
    if (!cred) return res.status(401).json({ error: 'Biometric credential not recognized' });

    // Update login timestamp
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = authService.generateToken(user._id, user.email);
    res.json({
      message: 'Biometric authentication successful',
      token,
      user: authService.sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
};

export const listBiometrics = async (req, res, next) => {
  try {
    const user = await AuthUser.findById(req.userId);
    const credentials = (user?.biometricCredentials || []).map(c => ({
      credentialId: c.credentialId,
      createdAt: c.createdAt
    }));
    res.json({ credentials });
  } catch (error) {
    next(error);
  }
};

export const deleteBiometric = async (req, res, next) => {
  try {
    await AuthUser.findByIdAndUpdate(req.userId, {
      $pull: { biometricCredentials: { credentialId: req.params.credentialId } }
    });
    res.json({ message: 'Biometric credential removed successfully' });
  } catch (error) {
    next(error);
  }
};

