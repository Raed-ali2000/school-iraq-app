const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function toMap(rows) { const m = {}; rows.forEach(s => { m[s.id] = s; }); return m; }

// GET /api/subjects
router.get('/', requireAuth, (req, res) => {
  res.json(toMap(getDB().prepare('SELECT * FROM subjects').all()));
});

// POST /api/subjects
router.post('/', requireAdmin, (req, res) => {
  const { id, name, teacher_id } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'id و name مطلوبان' });

  const db = getDB();
  db.prepare('INSERT INTO subjects (id, name, teacher_id) VALUES (?, ?, ?)').run(id, name, teacher_id || null);
  res.status(201).json(db.prepare('SELECT * FROM subjects WHERE id = ?').get(id));
});

// PUT /api/subjects/:id
router.put('/:id', requireAdmin, (req, res) => {
  const db  = getDB();
  const old = db.prepare('SELECT * FROM subjects WHERE id = ?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'المادة غير موجودة' });

  db.prepare('UPDATE subjects SET name = ?, teacher_id = ? WHERE id = ?')
    .run(req.body.name || old.name,
         req.body.teacher_id !== undefined ? req.body.teacher_id : old.teacher_id,
         req.params.id);
  res.json(db.prepare('SELECT * FROM subjects WHERE id = ?').get(req.params.id));
});

// DELETE /api/subjects/:id
router.delete('/:id', requireAdmin, (req, res) => {
  const r = getDB().prepare('DELETE FROM subjects WHERE id = ?').run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: 'المادة غير موجودة' });
  res.json({ ok: true });
});

module.exports = router;
