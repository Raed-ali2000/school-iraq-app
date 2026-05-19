const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/exam-schedule/:year  — { id: exam }
router.get('/:year', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM exam_schedule WHERE year=? ORDER BY date').all(req.params.year);
  const map  = {};
  rows.forEach(r => { map[r.id] = r; });
  res.json(map);
});

// POST /api/exam-schedule/:year
router.post('/:year', requireAdmin, (req, res) => {
  const { id, term, date, subject_id, section_id, start_time, end_time, location, notes } = req.body;
  if (!id || !term) return res.status(400).json({ error: 'id و term مطلوبان' });

  const db = getDB();
  db.prepare(`
    INSERT OR REPLACE INTO exam_schedule (id, year, term, date, subject_id, section_id, start_time, end_time, location, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.params.year, term, date || null, subject_id || null, section_id || null,
         start_time || null, end_time || null, location || null, notes || null);
  res.status(201).json(db.prepare('SELECT * FROM exam_schedule WHERE id=?').get(id));
});

// DELETE /api/exam-schedule/:year/:id
router.delete('/:year/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM exam_schedule WHERE id=? AND year=?').run(req.params.id, req.params.year);
  if (!r.changes) return res.status(404).json({ error: 'الامتحان غير موجود' });
  res.json({ ok: true });
});

module.exports = router;
