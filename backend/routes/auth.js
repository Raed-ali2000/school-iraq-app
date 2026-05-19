const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { getDB } = require('../db/connection');
const { JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_EXPIRES_IN, BCRYPT_ROUNDS, LOGIN_RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } = require('../config');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max: LOGIN_RATE_LIMIT_MAX,
  message: { error: 'محاولات كثيرة — انتظر 15 دقيقة' }
});

function makeTokens(user) {
  const payload = { id: user.id, role: user.role, email: user.email, name: user.name };
  const access  = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const refresh = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
  return { access, refresh };
}

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'البريد وكلمة المرور مطلوبان' });

  const db   = getDB();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!user) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });

  const { access, refresh } = makeTokens(user);
  const { password: _, ...safeUser } = user;
  safeUser.subject_ids = JSON.parse(safeUser.subject_ids || '[]');
  safeUser.section_ids = JSON.parse(safeUser.section_ids || '[]');

  res.json({ token: access, refresh, user: safeUser });
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refresh } = req.body;
  if (!refresh) return res.status(400).json({ error: 'refresh token مطلوب' });
  try {
    const decoded = jwt.verify(refresh, JWT_SECRET);
    const db   = getDB();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id);
    if (!user) return res.status(401).json({ error: 'المستخدم غير موجود' });
    const { access, refresh: newRefresh } = makeTokens(user);
    res.json({ token: access, refresh: newRefresh });
  } catch {
    res.status(401).json({ error: 'refresh token منتهي' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', require('../middleware/auth').requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' });
  }
  const db   = getDB();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const ok   = await bcrypt.compare(currentPassword, user.password);
  if (!ok) return res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة' });

  const hashed = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  db.prepare('UPDATE users SET password = ?, updated_at = datetime("now") WHERE id = ?')
    .run(hashed, req.user.id);
  res.json({ ok: true });
});

module.exports = router;
