const User = require('../models/User');

const create = async (req, res) => {
  try {
    const { email, password, role, status } = req.body;
    const emailNorm = (email || '').toLowerCase().trim();
    if (!emailNorm) {
      return res.status(400).json({ success: false, message: 'Email requis.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Mot de passe requis (min. 8 caractères).' });
    }
    const roleVal = role === 'admin' ? 'admin' : 'creator';
    const statusVal = status === 'approved' ? 'approved' : 'pending';
    const existing = await User.findOne({ email: emailNorm });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé.' });
    }
    const user = await User.create({
      email: emailNorm,
      password,
      role: roleVal,
      status: roleVal === 'admin' ? 'approved' : statusVal,
    });
    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({ success: true, user: userObj });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const list = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { role: 'creator' };
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      filter.status = status;
    }
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const approve = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', approvedAt: new Date(), rejectedReason: undefined },
      { new: true }
    ).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

const reject = async (req, res) => {
  try {
    const { reason } = req.body || {};
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected', rejectedReason: reason || undefined },
      { new: true }
    ).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message || 'Erreur serveur' });
  }
};

module.exports = { list, create, approve, reject };
