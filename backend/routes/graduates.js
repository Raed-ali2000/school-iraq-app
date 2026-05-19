const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/graduates  — { year: { sections: {}, subjects: {} } }
router.get('/', requireAuth, (req, res) => {
  const rows = getDB().prepare('SELECT * FROM graduates ORDER BY year DESC').all();
  const map  = {};
  rows.forEach(r => {
    if (!map[r.year]) map[r.year] = { sections: {} };
    const detail = r.details ? JSON.parse(r.details) : {};
    if (!map[r.year].sections[r.section_name]) {
      map[r.year].sections[r.section_name] = { students: {}, name: r.section_name, className: r.class_name };
    }
    map[r.year].sections[r.section_name].students[r.student_id] = {
      name: r.student_name, average: r.average, status: r.status, ...detail
    };
    if (detail.subjects) map[r.year].subjects = detail.subjects;
  });
  res.json(map);
});

// POST /api/graduates  — حفظ دفعة خريجين
// body: { year, yearData: { sections: {...}, subjects: [...] } }
router.post('/', requireAdmin, (req, res) => {
  const { year, yearData } = req.body;
  if (!year || !yearData) return res.status(400).json({ error: 'year و yearData مطلوبان' });

  const db   = getDB();
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO graduates (year, student_id, student_name, class_name, section_name, average, status, details)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    const subjects = yearData.subjects || [];
    for (const [secName, secData] of Object.entries(yearData.sections || {})) {
      for (const [stuId, stu] of Object.entries(secData.students || {})) {
        stmt.run(year, stuId, stu.name, secData.className || '', secName,
                 stu.average || null, stu.status || null,
                 JSON.stringify({ ...stu, subjects }));
      }
    }
  });
  tx();
  res.json({ ok: true });
});

module.exports = router;
