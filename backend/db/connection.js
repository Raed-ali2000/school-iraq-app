const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');
const bcrypt   = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'school.db');

let _db = null;

function getDB() {
  if (_db) return _db;

  _db = new Database(DB_PATH);

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  _db.exec(schema);

  console.log(`[DB] SQLite connected: ${DB_PATH}`);

  _seedDemoData(_db);

  return _db;
}

// ── إنشاء البيانات التجريبية عند أول تشغيل (إذا كان DB فارغاً) ──
function _seedDemoData(db) {
  const count = db.prepare('SELECT COUNT(*) as n FROM users').get().n;
  if (count > 0) return;

  console.log('[DB] أول تشغيل — إنشاء البيانات التجريبية...');

  const ROUNDS = 10;
  const users = [
    { id: 'admin001',      name: 'مدير المدرسة',     role: 'admin',      email: 'admin@school.iq',      password: bcrypt.hashSync('admin123',  ROUNDS) },
    { id: 'supervisor001', name: 'ناظر المدرسة',     role: 'supervisor', email: 'supervisor@school.iq', password: bcrypt.hashSync('super123',  ROUNDS) },
    { id: 'teacher001',    name: 'مدرس اللغة العربية', role: 'teacher',  email: 'teacher@school.iq',    password: bcrypt.hashSync('teacher123', ROUNDS), subject_ids: '["sub1"]', section_ids: '["sec1","sec2"]' },
    { id: 'parent001',     name: 'ولي الأمر',         role: 'parent',     email: 'parent@school.iq',     password: bcrypt.hashSync('parent123', ROUNDS),  student_id: 'stu1' },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id,name,role,email,password,subject_ids,section_ids,student_id)
    VALUES (@id,@name,@role,@email,@password,@subject_ids,@section_ids,@student_id)
  `);

  const classes = [
    { id: 'cls1', name: 'الصف الأول', level: 'متوسطة' },
    { id: 'cls2', name: 'الصف الثاني', level: 'متوسطة' },
    { id: 'cls3', name: 'الصف الثالث', level: 'إعدادية' },
  ];
  const insertClass = db.prepare('INSERT OR IGNORE INTO classes (id,name,level) VALUES (@id,@name,@level)');

  const sections = [
    { id: 'sec1', class_id: 'cls1', name: 'أ', teacher_id: 'teacher001' },
    { id: 'sec2', class_id: 'cls1', name: 'ب', teacher_id: 'teacher001' },
    { id: 'sec3', class_id: 'cls2', name: 'أ', teacher_id: null },
    { id: 'sec4', class_id: 'cls3', name: 'أ', teacher_id: null },
  ];
  const insertSection = db.prepare('INSERT OR IGNORE INTO sections (id,class_id,name,teacher_id) VALUES (@id,@class_id,@name,@teacher_id)');

  const subjects = [
    { id: 'sub1', name: 'اللغة العربية',   teacher_id: 'teacher001' },
    { id: 'sub2', name: 'الرياضيات',       teacher_id: null },
    { id: 'sub3', name: 'العلوم',          teacher_id: null },
    { id: 'sub4', name: 'اللغة الإنجليزية', teacher_id: null },
    { id: 'sub5', name: 'التربية الإسلامية', teacher_id: null },
  ];
  const insertSubject = db.prepare('INSERT OR IGNORE INTO subjects (id,name,teacher_id) VALUES (@id,@name,@teacher_id)');

  const students = [
    { id: 'stu1', name: 'أحمد محمد علي',    class_id: 'cls1', section_id: 'sec1', parent_uid: 'parent001', gender: 'male',   birth_date: '2010-03-15', enroll_date: '2024-09-01' },
    { id: 'stu2', name: 'فاطمة حسن كريم',   class_id: 'cls1', section_id: 'sec1', parent_uid: null,        gender: 'female', birth_date: '2010-07-22', enroll_date: '2024-09-01' },
    { id: 'stu3', name: 'علي جاسم محمود',   class_id: 'cls1', section_id: 'sec1', parent_uid: null,        gender: 'male',   birth_date: '2010-01-08', enroll_date: '2024-09-01' },
    { id: 'stu4', name: 'زينب عبد الله',    class_id: 'cls1', section_id: 'sec2', parent_uid: null,        gender: 'female', birth_date: '2010-11-30', enroll_date: '2024-09-01' },
    { id: 'stu5', name: 'حسين عمر فاضل',   class_id: 'cls1', section_id: 'sec2', parent_uid: null,        gender: 'male',   birth_date: '2010-05-18', enroll_date: '2024-09-01' },
    { id: 'stu6', name: 'مريم سعد جاسم',   class_id: 'cls2', section_id: 'sec3', parent_uid: null,        gender: 'female', birth_date: '2009-09-14', enroll_date: '2024-09-01' },
    { id: 'stu7', name: 'محمد عباس كريم',   class_id: 'cls3', section_id: 'sec4', parent_uid: null,        gender: 'male',   birth_date: '2008-02-25', enroll_date: '2024-09-01' },
  ];
  const insertStudent = db.prepare(`
    INSERT OR IGNORE INTO students (id,name,class_id,section_id,parent_uid,gender,birth_date,enroll_date)
    VALUES (@id,@name,@class_id,@section_id,@parent_uid,@gender,@birth_date,@enroll_date)
  `);

  const insertSettings = db.prepare('INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)');

  const seed = db.transaction(() => {
    users.forEach(u => insertUser.run({ subject_ids: '[]', section_ids: '[]', student_id: null, ...u }));
    classes.forEach(c => insertClass.run(c));
    sections.forEach(s => insertSection.run(s));
    subjects.forEach(s => insertSubject.run(s));
    students.forEach(s => insertStudent.run(s));
    insertSettings.run('schoolName', 'مدرسة النموذج المتوسطة');
    insertSettings.run('currentYear', '2024-2025');
    insertSettings.run('schoolType', 'متوسطة');
    insertSettings.run('governorate', 'بغداد');
    insertSettings.run('principalName', 'مدير المدرسة');
    insertSettings.run('logo', '🏫');
  });

  seed();
  console.log('[DB] البيانات التجريبية أُنشئت ✓ (4 مستخدمين، 7 طلاب، 3 صفوف، 5 مواد)');
}

module.exports = { getDB };
