const express = require('express');
const bcrypt  = require('bcryptjs');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { BCRYPT_ROUNDS } = require('../config');

const router = express.Router();

function safeUser(u) {
  if (!u) return null;
  const { password, ...rest } = u;
  rest.subject_ids = JSON.parse(rest.subject_ids || '[]');
  rest.section_ids = JSON.parse(rest.section_ids || '[]');
  return rest;
}

function allAsMap(db) {
  const rows = db.prepare('SELECT * FROM users').all();
  const map  = {};
  rows.forEach(u => { map[u.id] = safeUser(u); });
  return map;
}

// GET /api/users  — returns { id: userObj, ... }
router.get('/', requireAuth, (req, res) => {
  // ولي الأمر والمدرس يرون بياناتهم فقط
  if (['teacher', 'parent'].includes(req.user.role)) {
    const u = getDB().prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    return res.json({ [req.user.id]: safeUser(u) });
  }
  res.json(allAsMap(getDB()));
});

// GET /api/users/:id
router.get('/:id', requireAuth, (req, res) => {
  if (req.user.role === 'parent' && req.params.id !== req.user.id)
    return res.status(403).json({ error: 'غير مصرح' });

  const u = getDB().prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'المستخدم غير موجود' });
  res.json(safeUser(u));
});

// POST /api/users  — إنشاء مستخدم جديد
router.post('/', requireAdmin, async (req, res) => {
  const { id, name, role, email, password, phone, subject_ids, section_ids, student_id } = req.body;
  if (!id || !name || !role || !email || !password)
    return res.status(400).json({ error: 'الحقول المطلوبة: id, name, role, email, password' });

  const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const db = getDB();
  try {
    db.prepare(`
      INSERT INTO users (id, name, role, email, password, phone, subject_ids, section_ids, student_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, name, role, email.toLowerCase().trim(), hashed,
      phone || null,
      JSON.stringify(subject_ids || []),
      JSON.stringify(section_ids || []),
      student_id || null
    );
    res.status(201).json(safeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)));
  } catch (e) {
    if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'البريد الإلكتروني مستخدم مسبقاً' });
    throw e;
  }
});

// PUT /api/users/:id  — تعديل بيانات مستخدم
router.put('/:id', requireAdmin, async (req, res) => {
  const db = getDB();
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'المستخدم غير موجود' });

  const { name, role, email, password, phone, subject_ids, section_ids, student_id } = req.body;
  const newPass = password ? await bcrypt.hash(password, BCRYPT_ROUNDS) : existing.password;

  db.prepare(`
    UPDATE users SET
      name = ?, role = ?, email = ?, password = ?, phone = ?,
      subject_ids = ?, section_ids = ?, student_id = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    name  || existing.name,
    role  || existing.role,
    email ? email.toLowerCase().trim() : existing.email,
    newPass,
    phone !== undefined ? phone : existing.phone,
    JSON.stringify(subject_ids || JSON.parse(existing.subject_ids || '[]')),
    JSON.stringify(section_ids || JSON.parse(existing.section_ids || '[]')),
    student_id !== undefined ? student_id : existing.student_id,
    req.params.id
  );
  res.json(safeUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id)));
});

// DELETE /api/users/:id
router.delete('/:id', requireAdmin, (req, res) => {
  if (req.params.id === req.user.id)
    return res.status(400).json({ error: 'لا يمكن حذف حسابك الخاص' });

  const db = getDB();
  const r  = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'المستخدم غير موجود' });
  res.json({ ok: true });
});

module.exports = router;
