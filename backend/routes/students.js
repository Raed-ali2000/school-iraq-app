const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toMap(rows) {
  const m = {};
  rows.forEach(s => { m[s.id] = s; });
  return m;
}

// GET /api/students  — { id: studentObj, ... }
router.get('/', requireAuth, (req, res) => {
  const db = getDB();
  let rows;

  if (req.user.role === 'parent') {
    const u = db.prepare('SELECT student_id FROM users WHERE id = ?').get(req.user.id);
    if (!u?.student_id) return res.json({});
    rows = db.prepare('SELECT * FROM students WHERE id = ?').all(u.student_id);
  } else if (req.user.role === 'teacher') {
    const u = db.prepare('SELECT section_ids FROM users WHERE id = ?').get(req.user.id);
    const secIds = JSON.parse(u?.section_ids || '[]');
    if (!secIds.length) return res.json({});
    const ph = secIds.map(() => '?').join(',');
    rows = db.prepare(`SELECT * FROM students WHERE section_id IN (${ph})`).all(...secIds);
  } else {
    rows = db.prepare('SELECT * FROM students').all();
  }

  res.json(toMap(rows));
});

// GET /api/students/:id
router.get('/:id', requireAuth, (req, res) => {
  const s = getDB().prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'الطالب غير موجود' });
  res.json(s);
});

// POST /api/students
router.post('/', requireAdmin, (req, res) => {
  const { id, name, class_id, section_id, parent_uid, gender, birth_date, enroll_date } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id و name مطلوبان' });

  const db = getDB();
  db.prepare(`
    INSERT INTO students (id, name, class_id, section_id, parent_uid, gender, birth_date, enroll_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, class_id || null, section_id || null, parent_uid || null,
         gender || null, birth_date || null, enroll_date || null);

  res.status(201).json(db.prepare('SELECT * FROM students WHERE id = ?').get(id));
});

// PUT /api/students/:id
router.put('/:id', requireAdmin, (req, res) => {
  const db  = getDB();
  const old = db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'الطالب غير موجود' });

  const f = (field) => req.body[field] !== undefined ? req.body[field] : old[field];
  db.prepare(`
    UPDATE students SET
      name = ?, class_id = ?, section_id = ?, parent_uid = ?,
      gender = ?, birth_date = ?, enroll_date = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(f('name'), f('class_id'), f('section_id'), f('parent_uid'),
         f('gender'), f('birth_date'), f('enroll_date'), req.params.id);

  res.json(db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id));
});

// DELETE /api/students/:id
router.delete('/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'الطالب غير موجود' });
  res.json({ ok: true });
});

module.exports = router;
