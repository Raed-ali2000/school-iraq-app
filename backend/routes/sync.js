/* =====================================================
   routes/sync.js — مزامنة مع السيرفر السحابي
   Desktop (SQLite) ↔ Cloud (Supabase)
   ===================================================== */
const express = require('express');
const https   = require('https');
const http    = require('http');
const { getDB } = require('../db/connection');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const CLOUD_URL = process.env.CLOUD_API_URL || 'https://earnest-endurance-production-529e.up.railway.app/api';

let _cloudToken = null;
let _lastSync   = null;
let _syncStatus = 'idle'; // idle | syncing | success | error
let _syncMsg    = '';

/* ── helper: طلب HTTP/HTTPS ──────────────────────── */
function cloudRequest(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url  = new URL(CLOUD_URL + path);
    const lib  = url.protocol === 'https:' ? https : http;
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: url.hostname,
      port:     url.port || (url.protocol === 'https:' ? 443 : 80),
      path:     url.pathname + url.search,
      method,
      headers: {
        'Content-Type':  'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(data  ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };
    const req = lib.request(opts, res => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

/* ── تسجيل دخول للسحابة ─────────────────────────── */
async function _loginCloud(email, password) {
  const r = await cloudRequest('POST', '/auth/login', { email, password });
  if (r.status === 200 && r.body.token) {
    _cloudToken = r.body.token;
    return true;
  }
  return false;
}

/* ── GET /api/sync/status ────────────────────────── */
router.get('/status', requireAuth, (req, res) => {
  res.json({ status: _syncStatus, lastSync: _lastSync, message: _syncMsg });
});

/* ── POST /api/sync/connect ──────────────────────── */
router.post('/connect', requireAdmin, async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'البريد وكلمة المرور مطلوبان' });

  try {
    const ok = await _loginCloud(email, password);
    if (!ok) return res.status(401).json({ error: 'بيانات الدخول للسحابة غير صحيحة' });

    // حفظ البيانات في إعدادات النظام
    const db = getDB();
    db.prepare("UPDATE settings SET value=? WHERE key='cloud_email'").run(email);
    if (!db.prepare("SELECT key FROM settings WHERE key='cloud_email'").get()) {
      db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('cloud_email',?)").run(email);
    }
    db.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('cloud_email',?)").run(email);
    db.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('cloud_password',?)").run(password);

    res.json({ ok: true, message: 'تم الاتصال بالسيرفر السحابي' });
  } catch (e) {
    res.status(500).json({ error: 'تعذر الاتصال: ' + e.message });
  }
});

/* ── POST /api/sync/run ──────────────────────────── */
router.post('/run', requireAdmin, async (req, res) => {
  if (_syncStatus === 'syncing') return res.json({ ok: false, message: 'المزامنة جارية...' });

  const db = getDB();

  // جلب بيانات الاتصال المحفوظة
  const emailRow = db.prepare("SELECT value FROM settings WHERE key='cloud_email'").get();
  const passRow  = db.prepare("SELECT value FROM settings WHERE key='cloud_password'").get();

  const email    = req.body.email    || emailRow?.value;
  const password = req.body.password || passRow?.value;

  if (!email || !password) {
    return res.status(400).json({ error: 'لم يتم ربط السيرفر السحابي بعد — أدخل بيانات الدخول أولاً' });
  }

  _syncStatus = 'syncing';
  res.json({ ok: true, message: 'بدأت المزامنة في الخلفية' });

  // تشغيل المزامنة في الخلفية
  _runSync(db, email, password).catch(e => {
    _syncStatus = 'error';
    _syncMsg = e.message;
  });
});

async function _runSync(db, email, password) {
  try {
    // 1) تسجيل دخول للسحابة
    const ok = await _loginCloud(email, password);
    if (!ok) { _syncStatus = 'error'; _syncMsg = 'فشل تسجيل الدخول للسحابة'; return; }

    const year = db.prepare("SELECT value FROM settings WHERE key='current_year'").get()?.value || '2025-2026';

    // 2) سحب المستخدمين (مدرسون + أولياء أمور)
    await _pullUsers(db);

    // 3) سحب الدرجات من السحابة → حفظ في SQLite
    await _pullGrades(db, year);

    // 4) سحب الحضور من السحابة → حفظ في SQLite
    await _pullAttendance(db, year);

    // 5) رفع المستخدمين (مدرسون + أولياء أمور) من SQLite → السحابة
    await _pushUsers(db);

    // 6) رفع الطلاب والصفوف والمواد من SQLite → السحابة
    await _pushStudents(db);
    await _pushClasses(db);
    await _pushSubjects(db);

    _syncStatus = 'success';
    _lastSync   = new Date().toISOString();
    _syncMsg    = 'تمت المزامنة بنجاح';
    console.log('[SYNC] تمت المزامنة:', _lastSync);
  } catch (e) {
    _syncStatus = 'error';
    _syncMsg    = e.message;
    console.error('[SYNC ERROR]', e.message);
  }
}

/* ── سحب المستخدمين ──────────────────────────────── */
async function _pullUsers(db) {
  const r = await cloudRequest('GET', '/users', null, _cloudToken);
  if (r.status !== 200 || !Array.isArray(r.body)) return;

  const ins = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password, role, phone, subject_ids, section_ids, student_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const u of r.body) {
    if (u.role === 'admin') continue; // المدير موجود محلياً
    try {
      ins.run(
        u.id, u.name, u.email,
        '$cloud$', // كلمة مرور مؤقتة — يسجل دخوله من السحابة
        u.role, u.phone || '',
        JSON.stringify(u.subject_ids || []),
        JSON.stringify(u.section_ids || []),
        u.student_id || null
      );
    } catch {}
  }
}

/* ── سحب الدرجات ─────────────────────────────────── */
async function _pullGrades(db, year) {
  const students = db.prepare('SELECT id FROM students').all();

  const ins = db.prepare(`
    INSERT OR REPLACE INTO grades
      (student_id, subject_id, year, monthly1, monthly2, midterm, monthly3, monthly4, end_of_year, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?)
  `);

  for (const s of students) {
    const r = await cloudRequest('GET', `/grades/${year}/${s.id}`, null, _cloudToken);
    if (r.status !== 200 || !Array.isArray(r.body)) continue;

    for (const g of r.body) {
      try {
        ins.run(
          s.id, g.subject_id, year,
          g.monthly1 ?? null, g.monthly2 ?? null, g.midterm ?? null,
          g.monthly3 ?? null, g.monthly4 ?? null, g.end_of_year ?? null,
          g.notes || ''
        );
      } catch {}
    }
  }
}

/* ── سحب الحضور ──────────────────────────────────── */
async function _pullAttendance(db, year) {
  const r = await cloudRequest('GET', `/attendance/${year}/all`, null, _cloudToken);
  if (r.status !== 200 || !Array.isArray(r.body)) return;

  const ins = db.prepare(`
    INSERT OR REPLACE INTO attendance (student_id, date, year, section_id, status, notes)
    VALUES (?,?,?,?,?,?)
  `);

  for (const a of r.body) {
    try { ins.run(a.student_id, a.date, year, a.section_id, a.status, a.notes || ''); } catch {}
  }
}

/* ── رفع المستخدمين للسحابة ─────────────────────── */
async function _pushUsers(db) {
  const users = db.prepare("SELECT * FROM users WHERE role != 'admin'").all();
  for (const u of users) {
    await cloudRequest('POST', '/users', {
      id:          u.id,
      name:        u.name,
      email:       u.email,
      password:    u.password,
      pre_hashed:  true,
      role:        u.role,
      phone:       u.phone || '',
      subject_ids: (() => { try { return JSON.parse(u.subject_ids || '[]'); } catch { return []; } })(),
      section_ids: (() => { try { return JSON.parse(u.section_ids || '[]'); } catch { return []; } })(),
      student_id:  u.student_id || null,
    }, _cloudToken).catch(() => {});
  }
}

/* ── رفع الطلاب للسحابة ──────────────────────────── */
async function _pushStudents(db) {
  const students = db.prepare('SELECT * FROM students').all();
  for (const s of students) {
    await cloudRequest('POST', '/students', {
      id: s.id, name: s.name, class_id: s.class_id,
      section_id: s.section_id, gender: s.gender,
      birth_date: s.birth_date, enroll_date: s.enroll_date,
      parent_id: s.parent_id, notes: s.notes,
    }, _cloudToken).catch(() => {});
  }
}

/* ── رفع الصفوف للسحابة ──────────────────────────── */
async function _pushClasses(db) {
  const classes = db.prepare('SELECT * FROM classes').all();
  for (const c of classes) {
    await cloudRequest('POST', '/classes', {
      id: c.id, name: c.name, level: c.level,
    }, _cloudToken).catch(() => {});
  }
}

/* ── رفع المواد للسحابة ──────────────────────────── */
async function _pushSubjects(db) {
  const subjects = db.prepare('SELECT * FROM subjects').all();
  for (const s of subjects) {
    await cloudRequest('POST', '/subjects', {
      id: s.id, name: s.name, teacher_id: s.teacher_id,
    }, _cloudToken).catch(() => {});
  }
}

module.exports = router;
