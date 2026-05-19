const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/attendance/:year/:date/:sectionId
// returns { studentId: "present"|"absent"|"excused" }
router.get('/:year/:date/:sectionId', requireAuth, (req, res) => {
  const rows = getDB().prepare(
    'SELECT student_id, status FROM attendance WHERE year=? AND date=? AND section_id=?'
  ).all(req.params.year, req.params.date, req.params.sectionId);

  const map = {};
  rows.forEach(r => { map[r.student_id] = r.status; });
  res.json(map);
});

// GET /api/attendance/:year/student/:studentId/:sectionId
// returns { date: status }
router.get('/:year/student/:studentId/:sectionId', requireAuth, (req, res) => {
  const rows = getDB().prepare(
    'SELECT date, status FROM attendance WHERE year=? AND student_id=? AND section_id=?'
  ).all(req.params.year, req.params.studentId, req.params.sectionId);

  const map = {};
  rows.forEach(r => { map[r.date] = r.status; });
  res.json(map);
});

// PUT /api/attendance/:year/:date/:sectionId  — bulk save
// body: { studentId: "present"|"absent"|"excused", ... }
router.put('/:year/:date/:sectionId', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'غير مصرح' });

  const { year, date, sectionId } = req.params;
  const db   = getDB();
  const stmt = db.prepare(`
    INSERT INTO attendance (year, date, section_id, student_id, status)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(year, date, section_id, student_id) DO UPDATE SET status = excluded.status
  `);
  const tx = db.transaction(records => {
    for (const [stuId, status] of Object.entries(records)) {
      stmt.run(year, date, sectionId, stuId, status);
    }
  });
  tx(req.body);

  const rows = db.prepare(
    'SELECT student_id, status FROM attendance WHERE year=? AND date=? AND section_id=?'
  ).all(year, date, sectionId);
  const map = {};
  rows.forEach(r => { map[r.student_id] = r.status; });
  res.json(map);
});

// GET /api/attendance/:year  — full year data for admin
// returns { date: { sectionId: { studentId: status } } }
router.get('/:year', requireAuth, (req, res) => {
  if (['parent', 'teacher'].includes(req.user.role))
    return res.status(403).json({ error: 'استخدم endpoint المحدد' });

  const rows = getDB().prepare('SELECT * FROM attendance WHERE year=?').all(req.params.year);
  const out  = {};
  rows.forEach(r => {
    if (!out[r.date]) out[r.date] = {};
    if (!out[r.date][r.section_id]) out[r.date][r.section_id] = {};
    out[r.date][r.section_id][r.student_id] = r.status;
  });
  res.json(out);
});

module.exports = router;
