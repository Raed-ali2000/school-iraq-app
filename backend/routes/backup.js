const express = require('express');
const { getDB } = require('../db/connection');
const { requireAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const { BCRYPT_ROUNDS } = require('../config');

const router = express.Router();

// GET /api/backup  — تصدير كامل قاعدة البيانات كـ JSON
router.get('/', requireAdmin, (req, res) => {
  const db = getDB();
  const backup = {
    version:  '2.0',
    app:      'نظام إدارة المدارس العراقية',
    date:     new Date().toISOString(),
    settings: Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(r => {
      try { return [r.key, JSON.parse(r.value)]; } catch { return [r.key, r.value]; }
    })),
    users:      db.prepare('SELECT * FROM users').all(),
    classes:    db.prepare('SELECT * FROM classes').all(),
    sections:   db.prepare('SELECT * FROM sections').all(),
    subjects:   db.prepare('SELECT * FROM subjects').all(),
    students:   db.prepare('SELECT * FROM students').all(),
    grades:     db.prepare('SELECT * FROM grades').all(),
    attendance: db.prepare('SELECT * FROM attendance').all(),
    teacher_attendance: db.prepare('SELECT * FROM teacher_attendance').all(),
    notifications: db.prepare('SELECT * FROM notifications').all(),
    schedule:   db.prepare('SELECT * FROM schedule').all(),
    violations: db.prepare('SELECT * FROM violations').all(),
    exemptions: db.prepare('SELECT * FROM exemptions').all(),
    graduates:  db.prepare('SELECT * FROM graduates').all(),
    grade_locks: db.prepare('SELECT * FROM grade_locks').all(),
    exam_schedule: db.prepare('SELECT * FROM exam_schedule').all(),
  };
  res
    .set('Content-Disposition', `attachment; filename="school-backup-${new Date().toISOString().slice(0,10)}.json"`)
    .json(backup);
});

// POST /api/backup/restore  — استعادة من JSON
router.post('/restore', requireAdmin, async (req, res) => {
  const backup = req.body;
  if (!backup?.version || !backup?.users) return res.status(400).json({ error: 'ملف غير صالح' });

  const db = getDB();
  const tx = db.transaction(async () => {
    // إعدادات
    const settingsStmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(backup.settings || {})) {
      settingsStmt.run(k, JSON.stringify(v));
    }
    // جداول بسيطة — حذف ثم إدراج
    const tables = ['users','classes','sections','subjects','students','grades',
                    'attendance','teacher_attendance','notifications','schedule',
                    'violations','exemptions','graduates','grade_locks','exam_schedule'];
    for (const tbl of tables) {
      if (!backup[tbl]?.length) continue;
      db.prepare(`DELETE FROM ${tbl}`).run();
      const row = backup[tbl][0];
      const cols = Object.keys(row).filter(c => c !== 'id' || tbl === 'users' || typeof row.id === 'string');
      // إعادة بناء INSERT
      const keys = Object.keys(row);
      const ph   = keys.map(() => '?').join(',');
      const stmt = db.prepare(`INSERT OR IGNORE INTO ${tbl} (${keys.join(',')}) VALUES (${ph})`);
      for (const r of backup[tbl]) {
        stmt.run(...keys.map(k => r[k]));
      }
    }
  });

  try {
    tx();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
