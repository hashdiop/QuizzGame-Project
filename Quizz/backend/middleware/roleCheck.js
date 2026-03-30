const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Non authentifié.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Accès refusé. Rôle insuffisant.' });
    }
    next();
  };
};

const requireCreatorApproved = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Non authentifié.' });
  }
  if (req.user.role === 'admin') return next();
  if (req.user.role === 'creator') {
    if (req.user.status === 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Votre compte créateur a été rejeté. Contactez l’administrateur.',
      });
    }
    if (req.user.status === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Compte en attente de validation par un administrateur.',
      });
    }
  }
  next();
};

module.exports = { requireRole, requireCreatorApproved };
