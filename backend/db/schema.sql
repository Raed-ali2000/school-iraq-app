-- ===================================================
-- schema.sql — هيكل قاعدة بيانات نظام إدارة المدارس
-- SQLite 3 — كل مدرسة ملف .db واحد
-- ===================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- إعدادات المدرسة
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- المستخدمون (مدراء، ناظرون، مدرسون، أولياء أمور)
CREATE TABLE IF NOT EXISTS users (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  role         TEXT NOT NULL CHECK (role IN ('admin','supervisor','teacher','parent')),
  email        TEXT UNIQUE NOT NULL,
  password     TEXT NOT NULL,
  phone        TEXT,
  subject_ids  TEXT DEFAULT '[]',
  section_ids  TEXT DEFAULT '[]',
  student_id   TEXT,
  created_at   TEXT DEFAULT (datetime('now')),
  updated_at   TEXT DEFAULT (datetime('now'))
);

-- الصفوف الدراسية
CREATE TABLE IF NOT EXISTS classes (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  level      TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- الشعب
CREATE TABLE IF NOT EXISTS sections (
  id         TEXT PRIMARY KEY,
  class_id   TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  teacher_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- المواد الدراسية
CREATE TABLE IF NOT EXISTS subjects (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  teacher_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- الطلاب
CREATE TABLE IF NOT EXISTS students (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  class_id    TEXT,
  section_id  TEXT,
  parent_uid  TEXT,
  gender      TEXT,
  birth_date  TEXT,
  enroll_date TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- الدرجات
CREATE TABLE IF NOT EXISTS grades (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  year         TEXT NOT NULL,
  student_id   TEXT NOT NULL,
  subject_id   TEXT NOT NULL,
  monthly1     REAL,
  monthly2     REAL,
  midterm      REAL,
  monthly3     REAL,
  monthly4     REAL,
  end_of_year  REAL,
  updated_at   TEXT DEFAULT (datetime('now')),
  UNIQUE (year, student_id, subject_id)
);

-- حضور الطلاب
CREATE TABLE IF NOT EXISTS attendance (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  year       TEXT NOT NULL,
  date       TEXT NOT NULL,
  section_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('present','absent','excused')),
  UNIQUE (year, date, section_id, student_id)
);

-- دوام المدرسين
CREATE TABLE IF NOT EXISTS teacher_attendance (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  year       TEXT NOT NULL,
  date       TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  status     TEXT NOT NULL,
  UNIQUE (year, date, teacher_id)
);

-- الإشعارات
CREATE TABLE IF NOT EXISTS notifications (
  id      TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  message TEXT NOT NULL,
  date    TEXT NOT NULL,
  read    INTEGER DEFAULT 0
);

-- جدول الحصص الأسبوعي
CREATE TABLE IF NOT EXISTS schedule (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id TEXT NOT NULL,
  day        TEXT NOT NULL,
  period     INTEGER NOT NULL,
  subject_id TEXT,
  teacher_id TEXT,
  UNIQUE (section_id, day, period)
);

-- المخالفات
CREATE TABLE IF NOT EXISTS violations (
  id         TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  type       TEXT NOT NULL,
  severity   TEXT NOT NULL CHECK (severity IN ('low','medium','high')),
  date       TEXT NOT NULL,
  note       TEXT,
  teacher_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- الإعفاءات من الامتحانات
CREATE TABLE IF NOT EXISTS exemptions (
  id         TEXT PRIMARY KEY,
  year       TEXT NOT NULL,
  student_id TEXT NOT NULL,
  subject_id TEXT,
  term       TEXT,
  reason     TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- أرشيف الخريجين
CREATE TABLE IF NOT EXISTS graduates (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  year         TEXT NOT NULL,
  student_id   TEXT NOT NULL,
  student_name TEXT NOT NULL,
  class_name   TEXT,
  section_name TEXT,
  average      REAL,
  status       TEXT,
  details      TEXT
);

-- قفل الدرجات
CREATE TABLE IF NOT EXISTS grade_locks (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  year         TEXT NOT NULL,
  section_id   TEXT NOT NULL,
  subject_id   TEXT NOT NULL,
  student_id   TEXT NOT NULL,
  fields       TEXT NOT NULL DEFAULT '[]',
  teacher_name TEXT,
  locked_at    TEXT DEFAULT (datetime('now')),
  UNIQUE (year, section_id, subject_id, student_id)
);

-- جدول الامتحانات الفصلية
CREATE TABLE IF NOT EXISTS exam_schedule (
  id         TEXT PRIMARY KEY,
  year       TEXT NOT NULL,
  term       TEXT NOT NULL,
  date       TEXT,
  subject_id TEXT,
  section_id TEXT,
  start_time TEXT,
  end_time   TEXT,
  location   TEXT,
  notes      TEXT
);

-- فهارس للأداء
CREATE INDEX IF NOT EXISTS idx_students_section ON students(section_id);
CREATE INDEX IF NOT EXISTS idx_students_class   ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_grades_year_stu  ON grades(year, student_id);
CREATE INDEX IF NOT EXISTS idx_attend_year_date ON attendance(year, date, section_id);
CREATE INDEX IF NOT EXISTS idx_notifs_user      ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_violations_stu   ON violations(student_id);
CREATE INDEX IF NOT EXISTS idx_exempt_year      ON exemptions(year);
CREATE INDEX IF NOT EXISTS idx_exam_year        ON exam_schedule(year);
