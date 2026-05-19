/* ===================================================
   server.js — نظام إدارة المدارس العراقية
   خادم محلي: Node.js + Express + SQLite
   =================================================== */

require('dotenv').config();
const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const path       = require('path');

const { PORT, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX } = require('./config');
const { getDB } = require('./db/connection');

const app = express();

// ── الأمان ──────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: (origin, cb) => {
    // السماح لـ Electron (file://) وlocalhost والطلبات بدون origin
    const allowed = ['http://localhost', 'http://127.0.0.1',
                     'http://localhost:3000', 'http://127.0.0.1:3000'];
    if (!origin || allowed.some(o => origin.startsWith(o))) {
      cb(null, true);
    } else {
      cb(null, true); // سماح كامل — التطبيق محلي فقط
    }
  },
  credentials: true
}));

// ── Rate Limiting ────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  max:      RATE_LIMIT_MAX,
  message:  { error: 'طلبات كثيرة — حاول لاحقاً' }
}));

// ── Middleware ───────────────────────────────────────
app.use(express.json({ limit: '50mb' }));
app.use(morgan('dev'));

// تقديم ملفات الواجهة للمتصفحات الخارجية (المدرسون وأولياء الأمور عبر الشبكة)
// Electron يستخدم loadFile() مباشرة، لكن المتصفح يحتاج هذا السطر
const frontendPath = process.env.FRONTEND_PATH || path.join(__dirname, '..');
app.use(express.static(frontendPath));

// ── API Routes ───────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/settings',      require('./routes/settings'));
app.use('/api/users',         require('./routes/users'));
app.use('/api/students',      require('./routes/students'));
app.use('/api/classes',       require('./routes/classes'));
app.use('/api/subjects',      require('./routes/subjects'));
app.use('/api/grades',        require('./routes/grades'));
app.use('/api/attendance',    require('./routes/attendance'));
app.use('/api/schedule',      require('./routes/schedule'));
app.use('/api/teacher-att',   require('./routes/teacher-att'));
app.use('/api/violations',    require('./routes/violations'));
app.use('/api/exemptions',    require('./routes/exemptions'));
app.use('/api/graduates',     require('./routes/graduates'));
app.use('/api/grade-locks',   require('./routes/grade-locks'));
app.use('/api/exam-schedule', require('./routes/exam-schedule'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/backup',        require('./routes/backup'));
app.use('/api/sync',          require('./routes/sync'));

// Health check + معلومات الاتصال للشبكة
app.get('/api/health', (req, res) => {
  const os = require('os');
  const nets = os.networkInterfaces();
  const ips = [];
  for (const iface of Object.values(nets)) {
    for (const addr of iface) {
      if (addr.family === 'IPv4' && !addr.internal) ips.push(addr.address);
    }
  }
  res.json({ status: 'ok', time: new Date().toISOString(), networkIPs: ips, port: PORT });
});

// ── معالجة الأخطاء ──────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.stack || err.message);
  res.status(500).json({ error: 'خطأ في الخادم — تحقق من السجلات' });
});

// ── تهيئة DB ثم تشغيل الخادم ────────────────────────
try {
  getDB(); // تهيئة وإنشاء الجداول
} catch (e) {
  console.error('[FATAL] DB init failed:', e.message);
  process.exit(1);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════╗
║  نظام إدارة المدارس العراقية — الخادم     ║
║  http://localhost:${PORT}                     ║
║  قاعدة البيانات: ${process.env.DB_PATH || 'school.db'}           ║
╚═══════════════════════════════════════════╝
  `);
});

module.exports = app;
