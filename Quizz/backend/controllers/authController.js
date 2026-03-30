const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { validationResult } = require('express-validator');

const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé.' });
    }
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      role: 'creator',
      status: 'pending',
    });
    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({
      success: true,
      message: 'Compte créé. En attente de validation par un administrateur.',
      user: userObj,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
    }
    const match = await user.comparePassword(password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });
    }
    if (user.role === 'creator') {
      if (user.status === 'rejected') {
        return res.status(403).json({
          success: false,
          message: "Votre compte a été rejeté. Contactez l'administrateur.",
        });
      }
      if (user.status === 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Compte en attente de validation par un administrateur.',
        });
      }
    }
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
    const userObj = user.toObject();
    delete userObj.password;
    res.json({ success: true, token, user: userObj });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const getMe = async (req, res) => {
  try {
    res.json({ success: true, user: req.user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { register, login, getMe };
