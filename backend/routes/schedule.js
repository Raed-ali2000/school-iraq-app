const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function buildScheduleMap(rows) {
  const map = {};
  rows.forEach(r => {
    if (!map[r.section_id]) map[r.section_id] = {};
    const key = `${r.day}_${r.period}`;
    if (r.subject_id) map[r.section_id][key] = { subjectId: r.subject_id, teacherId: r.teacher_id };
  });
  return map;
}

// GET /api/schedule  — كل الجداول
router.get('/', requireAuth, (req, res) => {
  res.json(buildScheduleMap(getDB().prepare('SELECT * FROM schedule').all()));
});

// GET /api/schedule/:sectionId
router.get('/:sectionId', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM schedule WHERE section_id=?').all(req.params.sectionId);
  const map  = {};
  rows.forEach(r => {
    if (r.subject_id) map[`${r.day}_${r.period}`] = { subjectId: r.subject_id, teacherId: r.teacher_id };
  });
  res.json(map);
});

// PUT /api/schedule/:sectionId/:day/:period
router.put('/:sectionId/:day/:period', requireAdmin, (req, res) => {
  const { sectionId, day, period } = req.params;
  const { subjectId, teacherId } = req.body;
  const db = getDB();

  if (!subjectId) {
    db.prepare('DELETE FROM schedule WHERE section_id=? AND day=? AND period=?')
      .run(sectionId, day, parseInt(period));
  } else {
    db.prepare(`
      INSERT INTO schedule (section_id, day, period, subject_id, teacher_id)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(section_id, day, period) DO UPDATE SET
        subject_id = excluded.subject_id,
        teacher_id = excluded.teacher_id
    `).run(sectionId, day, parseInt(period), subjectId, teacherId || null);
  }
  res.json({ ok: true });
});

// DELETE /api/schedule/:sectionId  — حذف جدول شعبة كاملة
router.delete('/:sectionId', requireAdmin, (req, res) => {
  getDB().prepare('DELETE FROM schedule WHERE section_id=?').run(req.params.sectionId);
  res.json({ ok: true });
});

// PUT /api/schedule  — حفظ جدول كامل bulk
// body: { sectionId: { "day_period": { subjectId, teacherId } } }
router.put('/', requireAdmin, (req, res) => {
  const db   = getDB();
  const stmt = db.prepare(`
    INSERT INTO schedule (section_id, day, period, subject_id, teacher_id)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(section_id, day, period) DO UPDATE SET
      subject_id = excluded.subject_id,
      teacher_id = excluded.teacher_id
  `);
  const delStmt = db.prepare('DELETE FROM schedule WHERE section_id=? AND day=? AND period=?');

  const tx = db.transaction(allData => {
    for (const [secId, cells] of Object.entries(allData)) {
      for (const [key, cell] of Object.entries(cells)) {
        const [day, period] = key.split('_');
        if (!cell || !cell.subjectId) {
          delStmt.run(secId, day, parseInt(period));
        } else {
          stmt.run(secId, day, parseInt(period), cell.subjectId, cell.teacherId || null);
        }
      }
    }
  });
  tx(req.body);
  res.json({ ok: true });
});

module.exports = router;
