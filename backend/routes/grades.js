const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// بناء هيكل { studentId: { subjectId: { monthly1, ... } } }
function buildGradeMap(rows) {
  const map = {};
  rows.forEach(r => {
    if (!map[r.student_id]) map[r.student_id] = {};
    map[r.student_id][r.subject_id] = {
      monthly1:   r.monthly1,
      monthly2:   r.monthly2,
      midterm:    r.midterm,
      monthly3:   r.monthly3,
      monthly4:   r.monthly4,
      endOfYear:  r.end_of_year
    };
    // إزالة القيم null للتوافق مع المنطق الأمامي
    Object.keys(map[r.student_id][r.subject_id]).forEach(k => {
      if (map[r.student_id][r.subject_id][k] === null)
        delete map[r.student_id][r.subject_id][k];
    });
  });
  return map;
}

// GET /api/grades/:year  — { studentId: { subjectId: grades } }
router.get('/:year', requireAuth, (req, res) => {
  const db   = getDB();
  let   rows;

  if (req.user.role === 'parent') {
    const u = db.prepare('SELECT student_id FROM users WHERE id = ?').get(req.user.id);
    if (!u?.student_id) return res.json({});
    rows = db.prepare('SELECT * FROM grades WHERE year = ? AND student_id = ?').all(req.params.year, u.student_id);
  } else if (req.user.role === 'teacher') {
    const u = db.prepare('SELECT section_ids, subject_ids FROM users WHERE id = ?').get(req.user.id);
    const secIds = JSON.parse(u?.section_ids || '[]');
    const subIds = JSON.parse(u?.subject_ids || '[]');
    if (!secIds.length) return res.json({});
    const secPh = secIds.map(() => '?').join(',');
    const studs = db.prepare(`SELECT id FROM students WHERE section_id IN (${secPh})`).all(...secIds);
    const stuIds = studs.map(s => s.id);
    if (!stuIds.length) return res.json({});
    const stuPh = stuIds.map(() => '?').join(',');
    if (subIds.length) {
      const subPh = subIds.map(() => '?').join(',');
      rows = db.prepare(`SELECT * FROM grades WHERE year = ? AND student_id IN (${stuPh}) AND subject_id IN (${subPh})`)
               .all(req.params.year, ...stuIds, ...subIds);
    } else {
      rows = db.prepare(`SELECT * FROM grades WHERE year = ? AND student_id IN (${stuPh})`).all(req.params.year, ...stuIds);
    }
  } else {
    rows = db.prepare('SELECT * FROM grades WHERE year = ?').all(req.params.year);
  }

  res.json(buildGradeMap(rows));
});

// GET /api/grades/:year/:studentId  — { subjectId: grades }
router.get('/:year/:studentId', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM grades WHERE year = ? AND student_id = ?')
                      .all(req.params.year, req.params.studentId);
  const map  = buildGradeMap(rows);
  res.json(map[req.params.studentId] || {});
});

// PUT /api/grades/:year/:studentId/:subjectId
router.put('/:year/:studentId/:subjectId', requireAuth, (req, res) => {
  if (req.user.role === 'parent') return res.status(403).json({ error: 'غير مصرح' });

  const db = getDB();
  const { year, studentId, subjectId } = req.params;
  const existing = db.prepare('SELECT * FROM grades WHERE year=? AND student_id=? AND subject_id=?')
                     .get(year, studentId, subjectId) || {};

  const fv = (col, jsonKey) => req.body[jsonKey] !== undefined ? req.body[jsonKey] : (existing[col] ?? null);

  db.prepare(`
    INSERT INTO grades (year, student_id, subject_id, monthly1, monthly2, midterm, monthly3, monthly4, end_of_year, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(year, student_id, subject_id) DO UPDATE SET
      monthly1    = excluded.monthly1,
      monthly2    = excluded.monthly2,
      midterm     = excluded.midterm,
      monthly3    = excluded.monthly3,
      monthly4    = excluded.monthly4,
      end_of_year = excluded.end_of_year,
      updated_at  = datetime('now')
  `).run(
    year, studentId, subjectId,
    fv('monthly1',   'monthly1'),
    fv('monthly2',   'monthly2'),
    fv('midterm',    'midterm'),
    fv('monthly3',   'monthly3'),
    fv('monthly4',   'monthly4'),
    fv('end_of_year','endOfYear')
  );

  const updated = db.prepare('SELECT * FROM grades WHERE year=? AND student_id=? AND subject_id=?')
                    .get(year, studentId, subjectId);
  res.json({
    monthly1:  updated.monthly1,
    monthly2:  updated.monthly2,
    midterm:   updated.midterm,
    monthly3:  updated.monthly3,
    monthly4:  updated.monthly4,
    endOfYear: updated.end_of_year
  });
});

module.exports = router;
