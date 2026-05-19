const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/teacher-att/:year/:date  — { teacherId: status }
router.get('/:year/:date', requireAuth, (req, res) => {
  const rows = getDB().prepare(
    'SELECT teacher_id, status FROM teacher_attendance WHERE year=? AND date=?'
  ).all(req.params.year, req.params.date);
  const map = {};
  rows.forEach(r => { map[r.teacher_id] = r.status; });
  res.json(map);
});

// GET /api/teacher-att/:year/monthly/:teacherId  — { date: status }
router.get('/:year/monthly/:teacherId', requireAuth, (req, res) => {
  const rows = getDB().prepare(
    'SELECT date, status FROM teacher_attendance WHERE year=? AND teacher_id=?'
  ).all(req.params.year, req.params.teacherId);
  const map = {};
  rows.forEach(r => { map[r.date] = r.status; });
  res.json(map);
});

// PUT /api/teacher-att/:year/:date  — bulk save { teacherId: status }
router.put('/:year/:date', requireAdmin, (req, res) => {
  const { year, date } = req.params;
  const db   = getDB();
  const stmt = db.prepare(`
    INSERT INTO teacher_attendance (year, date, teacher_id, status)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(year, date, teacher_id) DO UPDATE SET status = excluded.status
  `);
  const tx = db.transaction(records => {
    for (const [tid, status] of Object.entries(records)) {
      stmt.run(year, date, tid, status);
    }
  });
  tx(req.body);
  res.json({ ok: true });
});

module.exports = router;
