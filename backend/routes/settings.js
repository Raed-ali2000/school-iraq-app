const express = require('express');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function getAll(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out  = {};
  rows.forEach(r => { try { out[r.key] = JSON.parse(r.value); } catch { out[r.key] = r.value; } });
  return out;
}

// GET /api/settings
router.get('/', requireAuth, (req, res) => {
  res.json(getAll(getDB()));
});

// PUT /api/settings
router.put('/', requireAdmin, (req, res) => {
  const db   = getDB();
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const tx   = db.transaction(data => {
    for (const [k, v] of Object.entries(data)) {
      stmt.run(k, JSON.stringify(v));
    }
  });
  tx(req.body);
  res.json(getAll(db));
});

module.exports = router;
