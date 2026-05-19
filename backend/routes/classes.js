const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// بناء هيكل { id: { name, level, sections: { id: { name, teacherId } } } }
function buildClassMap(db) {
  const classes  = db.prepare('SELECT * FROM classes').all();
  const sections = db.prepare('SELECT * FROM sections').all();
  const map = {};
  classes.forEach(c => { map[c.id] = { ...c, sections: {} }; });
  sections.forEach(s => {
    if (map[s.class_id]) {
      map[s.class_id].sections[s.id] = { name: s.name, teacherId: s.teacher_id };
    }
  });
  return map;
}

// GET /api/classes
router.get('/', requireAuth, (req, res) => {
  res.json(buildClassMap(getDB()));
});

// POST /api/classes
router.post('/', requireAdmin, (req, res) => {
  const { id, name, level } = req.body;
  if (!id || !name || !level) return res.status(400).json({ error: 'id, name, level مطلوبة' });

  const db = getDB();
  db.prepare('INSERT INTO classes (id, name, level) VALUES (?, ?, ?)').run(id, name, level);
  res.status(201).json(buildClassMap(db));
});

// PUT /api/classes/:id
router.put('/:id', requireAdmin, (req, res) => {
  const db  = getDB();
  const old = db.prepare('SELECT * FROM classes WHERE id = ?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'الصف غير موجود' });

  db.prepare('UPDATE classes SET name = ?, level = ? WHERE id = ?')
    .run(req.body.name || old.name, req.body.level || old.level, req.params.id);
  res.json(buildClassMap(db));
});

// DELETE /api/classes/:id
router.delete('/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM classes WHERE id = ?').run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'الصف غير موجود' });
  res.json({ ok: true });
});

// POST /api/classes/:classId/sections
router.post('/:classId/sections', requireAdmin, (req, res) => {
  const { id, name, teacher_id } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id و name مطلوبان' });

  const db = getDB();
  const cls = db.prepare('SELECT id FROM classes WHERE id = ?').get(req.params.classId);
  if (!cls) return res.status(404).json({ error: 'الصف غير موجود' });

  db.prepare('INSERT OR REPLACE INTO sections (id, class_id, name, teacher_id) VALUES (?, ?, ?, ?)')
    .run(id, req.params.classId, name, teacher_id || null);
  res.status(201).json(buildClassMap(db));
});

// PUT /api/classes/:classId/sections/:sectionId
router.put('/:classId/sections/:sectionId', requireAdmin, (req, res) => {
  const db  = getDB();
  const sec = db.prepare('SELECT * FROM sections WHERE id = ? AND class_id = ?')
                .get(req.params.sectionId, req.params.classId);
  if (!sec) return res.status(404).json({ error: 'الشعبة غير موجودة' });

  db.prepare('UPDATE sections SET name = ?, teacher_id = ? WHERE id = ?')
    .run(req.body.name || sec.name,
         req.body.teacher_id !== undefined ? req.body.teacher_id : sec.teacher_id,
         req.params.sectionId);
  res.json(buildClassMap(db));
});

// DELETE /api/classes/:classId/sections/:sectionId
router.delete('/:classId/sections/:sectionId', requireAdmin, (req, res) => {
  const r = getDB()
    .prepare('DELETE FROM sections WHERE id = ? AND class_id = ?')
    .run(req.params.sectionId, req.params.classId);
  if (!r.changes) return res.status(404).json({ error: 'الشعبة غير موجودة' });
  res.json({ ok: true });
});

module.exports = router;
