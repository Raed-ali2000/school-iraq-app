const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'غير مصرح — يجب تسجيل الدخول' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'رمز الجلسة منتهي — أعد تسجيل الدخول' });
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'صلاحية المدير مطلوبة' });
    }
    next();
  });
}

function requireAdminOrSupervisor(req, res, next) {
  requireAuth(req, res, () => {
    if (!['admin', 'supervisor'].includes(req.user.role)) {
      return res.status(403).json({ error: 'غير مصرح' });
    }
    next();
  });
}

module.exports = { requireAuth, requireAdmin, requireAdminOrSupervisor };
