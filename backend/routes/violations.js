const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toMap(rows) {
  const map = {};
  rows.forEach(r => {
    if (!map[r.student_id]) map[r.student_id] = {};
    map[r.student_id][r.id] = r;
  });
  return map;
}

// GET /api/violations  — { studentId: { id: violation } }
router.get('/', requireAuth, (req, res) => {
  res.json(toMap(getDB().prepare('SELECT * FROM violations ORDER BY date DESC').all()));
});

// GET /api/violations/:studentId
router.get('/:studentId', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM violations WHERE student_id=? ORDER BY date DESC').all(req.params.studentId);
  const map  = {};
  rows.forEach(r => { map[r.id] = r; });
  res.json(map);
});

// POST /api/violations
router.post('/', requireAdmin, (req, res) => {
  const { id, student_id, type, severity, date, note, teacher_id } = req.body;
  if (!id || !student_id || !type || !severity || !date)
    return res.status(400).json({ error: 'الحقول المطلوبة: id, student_id, type, severity, date' });

  const db = getDB();
  db.prepare(`
    INSERT INTO violations (id, student_id, type, severity, date, note, teacher_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, student_id, type, severity, date, note || null, teacher_id || null);
  res.status(201).json(db.prepare('SELECT * FROM violations WHERE id=?').get(id));
});

// DELETE /api/violations/:id
router.delete('/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM violations WHERE id=?').run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'المخالفة غير موجودة' });
  res.json({ ok: true });
});

module.exports = router;
