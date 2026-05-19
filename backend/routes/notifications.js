const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications/:userId  — { id: notif }
router.get('/:userId', requireAuth, (req, res) => {
  if (req.user.role === 'parent' && req.params.userId !== req.user.id)
    return res.status(403).json({ error: 'غير مصرح' });

  const rows = getDB().prepare(
    'SELECT * FROM notifications WHERE user_id=? ORDER BY date DESC LIMIT 100'
  ).all(req.params.userId);
  const map = {};
  rows.forEach(r => { map[r.id] = { ...r, read: r.read === 1 }; });
  res.json(map);
});

// POST /api/notifications/:userId
router.post('/:userId', requireAuth, (req, res) => {
  const { id, message } = req.body;
  if (!id || !message) return res.status(400).json({ error: 'id و message مطلوبان' });

  const db = getDB();
  db.prepare('INSERT INTO notifications (id, user_id, message, date) VALUES (?, ?, ?, datetime("now"))')
    .run(id, req.params.userId, message);
  res.status(201).json(db.prepare('SELECT * FROM notifications WHERE id=?').get(id));
});

// PUT /api/notifications/:userId/:notifId/read  — تحديد كمقروء
router.put('/:userId/:notifId/read', requireAuth, (req, res) => {
  getDB().prepare('UPDATE notifications SET read=1 WHERE id=? AND user_id=?')
         .run(req.params.notifId, req.params.userId);
  res.json({ ok: true });
});

module.exports = router;
