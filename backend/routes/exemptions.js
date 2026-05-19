const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/exemptions/:year  — { id: exemption }
router.get('/:year', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM exemptions WHERE year=?').all(req.params.year);
  const map  = {};
  rows.forEach(r => { map[r.id] = r; });
  res.json(map);
});

// POST /api/exemptions/:year
router.post('/:year', requireAdmin, (req, res) => {
  const { id, student_id, subject_id, term, reason } = req.body;
  if (!id || !student_id) return res.status(400).json({ error: 'id و student_id مطلوبان' });

  const db = getDB();
  db.prepare(`
    INSERT OR REPLACE INTO exemptions (id, year, student_id, subject_id, term, reason)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, req.params.year, student_id, subject_id || null, term || null, reason || null);
  res.status(201).json(db.prepare('SELECT * FROM exemptions WHERE id=?').get(id));
});

// DELETE /api/exemptions/:year/:id
router.delete('/:year/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM exemptions WHERE id=? AND year=?').run(req.params.id, req.params.year);
  if (!r.changes) return res.status(404).json({ error: 'الإعفاء غير موجود' });
  res.json({ ok: true });
});

module.exports = router;
