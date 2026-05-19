/* ===================================================
   config.js - إعدادات Firebase وثوابت النظام
   =================================================== */

// إعدادات Firebase - يمكن تجاوزها من واجهة المدير
(function _loadFirebaseConfig() {
  try {
    const saved = localStorage.getItem("sms_firebase_config");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.apiKey && !parsed.apiKey.includes("XXXX")) {
        window._FIREBASE_CONFIG_OVERRIDE = parsed;
      }
    }
  } catch(e) {}
})();

const FIREBASE_CONFIG = window._FIREBASE_CONFIG_OVERRIDE || {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "school-system-xxxx.firebaseapp.com",
  databaseURL: "https://school-system-xxxx-default-rtdb.firebaseio.com",
  projectId: "school-system-xxxx",
  storageBucket: "school-system-xxxx.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxxxxxxxxxx"
};

// ثوابت النظام
const APP_VERSION = "1.0.0";
const APP_NAME = "نظام إدارة المدرسة";
const DB_ROOT = "school_system";

// مفاتيح LocalStorage
const LS_KEYS = {
  USER:        "sms_user",
  SETTINGS:    "sms_settings",
  USERS:       "sms_users",
  STUDENTS:    "sms_students",
  CLASSES:     "sms_classes",
  SUBJECTS:    "sms_subjects",
  GRADES:      "sms_grades",
  ATTENDANCE:  "sms_attendance",
  NOTIFS:       "sms_notifs",
  CURRENT_YEAR: "sms_year",
  SYNC_QUEUE:   "sms_sync_queue",
  SCHEDULE:     "sms_schedule",
  TEACHER_ATT:  "sms_teacher_att",
  SAVED_ACCS:   "sms_saved_accs",
  GRADUATES:    "sms_graduates",
  EXEMPTIONS:   "sms_exemptions",
  GRADE_LOCKS:  "sms_grade_locks",
  VIOLATIONS:   "sms_violations",
  EXAM_SCHEDULE:"sms_exam_schedule"
};

// أنواع المخالفات
const VIOLATION_TYPES = [
  "إنذار شفهي","إنذار خطي","ملاحظة سلوكية",
  "غياب متكرر","تأخر متكرر","إخلال بالنظام",
  "غش في الامتحان","إتلاف ممتلكات","عدم احترام","أخرى"
];
const VIOLATION_SEV = {
  low:    { label:"خفيف",  color:"#92400e", bg:"#fef3c7" },
  medium: { label:"متوسط", color:"#9a3412", bg:"#ffedd5" },
  high:   { label:"شديد",  color:"#991b1b", bg:"#fee2e2" }
};

// فصول الامتحانات
const EXAM_TERMS = ["الفصل الأول","نصف السنة","الفصل الثاني","آخر السنة"];

// نظام الدرجات (وزارة التربية العراقية) - كل حقل من 100
const GRADE_SYSTEM = {
  monthly1:  { label: "شهري 1",       max: 100 },
  monthly2:  { label: "شهري 2",       max: 100 },
  midterm:   { label: "نصف السنة",    max: 100 },
  monthly3:  { label: "شهري 3",       max: 100 },
  monthly4:  { label: "شهري 4",       max: 100 },
  endOfYear: { label: "آخر السنة",    max: 100 },
};
const GRADE_TOTAL      = 100;
const PASS_PERCENT     = 50;
const GRADE_SHOW_TOTAL = true;

// تفصيل درجات مادة واحدة وحساب المعدلات
function calcGradeBreakdown(g) {
  if (!g) g = {};
  const m1  = Number(g.monthly1)  || 0;
  const m2  = Number(g.monthly2)  || 0;
  const mid = Number(g.midterm)   || 0;
  const m3  = Number(g.monthly3)  || 0;
  const m4  = Number(g.monthly4)  || 0;
  const ey  = Number(g.endOfYear) || 0;
  const term1  = Math.round((m1 + m2) / 2);          // معدل الفصل الأول
  const term2  = Math.round((m3 + m4) / 2);          // معدل الفصل الثاني
  const annual = Math.round((term1 + mid + term2) / 3); // السنوي
  // النتيجة النهائية = (السنوي + آخر السنة) / 2  إذا أُدخلت آخر السنة
  const hasEY      = g.endOfYear !== undefined && g.endOfYear !== null && g.endOfYear !== "";
  const finalResult = hasEY ? Math.round((annual + ey) / 2) : annual;
  return { m1, m2, term1, mid, m3, m4, term2, annual, ey, hasEY, finalResult };
}

// مستويات المدرسة
const SCHOOL_LEVELS = ["متوسطة", "إعدادية"];

// الأدوار
const ROLES = {
  ADMIN:      "admin",
  SUPERVISOR: "supervisor",  // ناظر - يرى كل شيء بدون تعديل
  TEACHER:    "teacher",
  PARENT:     "parent"
};
const ROLE_LABELS = {
  admin:      "مدير المدرسة",
  supervisor: "ناظر / وكيل مدير",
  teacher:    "مدرس",
  parent:     "ولي أمر"
};

// الصلاحيات: ما يمكن للناظر فعله (قراءة فقط)
const SUPERVISOR_READONLY_PAGES = [
  "dashboard", "students", "grades", "attendance",
  "teachers", "subjects", "parents", "reports",
  "stats", "schedule", "year"
];

// حالات الحضور
const ATTEND_STATUS = {
  PRESENT: "present",
  ABSENT:  "absent",
  EXCUSED: "excused"
};
const ATTEND_LABELS = { present: "حاضر", absent: "غائب", excused: "مجاز" };

// جدول الحصص
const SCHOOL_DAYS    = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس"];
const SCHOOL_PERIODS = [1,2,3,4,5,6];

// السنة الدراسية الحالية
function getCurrentYear() {
  const saved = localStorage.getItem(LS_KEYS.CURRENT_YEAR);
  if (saved) return saved;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return m >= 9 ? `${y}-${y+1}` : `${y-1}-${y}`;
}

// تنسيق التاريخ بالعربية
function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("ar-IQ", {
      year: "numeric", month: "long", day: "numeric"
    });
  } catch { return dateStr; }
}

// تاريخ اليوم بصيغة YYYY-MM-DD
function todayStr() {
  return new Date().toISOString().split("T")[0];
}

// توليد ID فريد
function genId(prefix = "") {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// النتيجة النهائية للمادة (= السنوي، أو (السنوي+آخرالسنة)÷2 إذا أُدخلت)
function calcTotal(gradeObj) {
  return calcGradeBreakdown(gradeObj).finalResult;
}

function isPass(total) { return total >= PASS_PERCENT; }

// حساب المعدل لطالب عبر جميع موادّه (تقريب للأعلى دائماً)
function calcAverage(gradesObj) {
  if (!gradesObj) return 0;
  const totals = Object.values(gradesObj).map(g => calcTotal(g));
  if (!totals.length) return 0;
  return Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
}

// ════════════════════════════════════════════════════════
// أمان — تعقيم HTML لمنع XSS
// يجب استخدامها دائماً عند إدراج بيانات المستخدم في innerHTML
// ════════════════════════════════════════════════════════
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const esc = escapeHtml; // اختصار للاستخدام في القوالب

// ════════════════════════════════════════════════════════
// مراقبة حجم LocalStorage — يُعرض تحذير عند الاقتراب من الحد
// ════════════════════════════════════════════════════════
function checkStorageHealth() {
  try {
    let bytes = 0;
    for (const key of Object.values(LS_KEYS)) {
      const item = localStorage.getItem(key);
      if (item) bytes += item.length * 2; // UTF-16 = 2 bytes per char
    }
    const mb = +(bytes / (1024 * 1024)).toFixed(2);
    if (mb > 3.5 && window.showToast) {
      showToast(
        `⚠️ البيانات المحلية ${mb}MB من أصل 5MB — صدّر نسخة احتياطية الآن لتجنب فقدان البيانات`,
        'warning', 12000
      );
    }
    return mb;
  } catch(e) { return 0; }
}
