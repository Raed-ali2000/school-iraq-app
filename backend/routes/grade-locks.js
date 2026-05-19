const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// بناء هيكل { "year||secId||subId": { teacherName, students: { stuId: { fields[], lockedAt } } } }
function buildLocksMap(rows) {
  const map = {};
  rows.forEach(r => {
    const key = `${r.year}||${r.section_id}||${r.subject_id}`;
    if (!map[key]) map[key] = { teacherName: r.teacher_name || '', students: {} };
    map[key].students[r.student_id] = {
      fields: JSON.parse(r.fields || '[]'),
      lockedAt: r.locked_at
    };
  });
  return map;
}

// GET /api/grade-locks
router.get('/', requireAuth, (req, res) => {
  res.json(buildLocksMap(getDB().prepare('SELECT * FROM grade_locks').all()));
});

// PUT /api/grade-locks/:year/:sectionId/:subjectId/:studentId  — قفل حقول
router.put('/:year/:sectionId/:subjectId/:studentId', requireAdmin, (req, res) => {
  const { year, sectionId, subjectId, studentId } = req.params;
  const { fields, teacherName } = req.body;
  if (!fields || !Array.isArray(fields)) return res.status(400).json({ error: 'fields مطلوب (array)' });

  const db       = getDB();
  const existing = db.prepare('SELECT fields FROM grade_locks WHERE year=? AND section_id=? AND subject_id=? AND student_id=?')
                     .get(year, sectionId, subjectId, studentId);
  const old = existing ? JSON.parse(existing.fields) : [];
  const merged = [...new Set([...old, ...fields])];

  db.prepare(`
    INSERT INTO grade_locks (year, section_id, subject_id, student_id, fields, teacher_name, locked_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(year, section_id, subject_id, student_id) DO UPDATE SET
      fields = excluded.fields, teacher_name = excluded.teacher_name, locked_at = excluded.locked_at
  `).run(year, sectionId, subjectId, studentId, JSON.stringify(merged), teacherName || null);

  res.json({ ok: true, fields: merged });
});

// DELETE /api/grade-locks/:year/:sectionId/:subjectId/:studentId  — فتح حقول
router.delete('/:year/:sectionId/:subjectId/:studentId', requireAdmin, (req, res) => {
  const { year, sectionId, subjectId, studentId } = req.params;
  const { fields } = req.body; // إن فارغ = فتح الكل
  const db = getDB();

  if (!fields || !fields.length) {
    db.prepare('DELETE FROM grade_locks WHERE year=? AND section_id=? AND subject_id=? AND student_id=?')
      .run(year, sectionId, subjectId, studentId);
    return res.json({ ok: true });
  }

  const existing = db.prepare('SELECT fields FROM grade_locks WHERE year=? AND section_id=? AND subject_id=? AND student_id=?')
                     .get(year, sectionId, subjectId, studentId);
  if (!existing) return res.json({ ok: true });
  const remaining = JSON.parse(existing.fields).filter(f => !fields.includes(f));
  if (!remaining.length) {
    db.prepare('DELETE FROM grade_locks WHERE year=? AND section_id=? AND subject_id=? AND student_id=?')
      .run(year, sectionId, subjectId, studentId);
  } else {
    db.prepare('UPDATE grade_locks SET fields=? WHERE year=? AND section_id=? AND subject_id=? AND student_id=?')
      .run(JSON.stringify(remaining), year, sectionId, subjectId, studentId);
  }
  res.json({ ok: true });
});

// DELETE /api/grade-locks/:year/:sectionId/:subjectId  — فتح كل الشعبة/المادة
router.delete('/:year/:sectionId/:subjectId', requireAdmin, (req, res) => {
  getDB().prepare('DELETE FROM grade_locks WHERE year=? AND section_id=? AND subject_id=?')
         .run(req.params.year, req.params.sectionId, req.params.subjectId);
  res.json({ ok: true });
});

module.exports = router;
