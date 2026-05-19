/* ===================================================
   db.js - طبقة البيانات
   LocalStorage (cache أولوية فورية) +
   Backend API  (SQLite دائم - http://localhost:3000)
   =================================================== */

const DB = (() => {

  /* ════════════════════════════════════════════════
     API Layer — اتصال بالخادم المحلي
     ════════════════════════════════════════════════ */
  // Electron: origin = file:// → نستخدم localhost مباشرة
  // تحديد بيئة التشغيل
  const CLOUD_URL    = 'https://earnest-endurance-production-529e.up.railway.app/api';
  const _isCapacitor = !!(window.Capacitor || window.location.protocol === 'capacitor:');
  const _isLocal     = window.location.protocol === 'file:' ||
                       window.location.hostname === '127.0.0.1' ||
                       window.location.hostname === 'localhost';
  // Capacitor (موبايل) → سحابة | Electron/file → محلي | متصفح خارجي → سحابة
  const API_BASE = (_isCapacitor || !_isLocal) ? CLOUD_URL : 'http://127.0.0.1:3000/api';
  let _apiToken   = localStorage.getItem('sms_jwt') || null;
  let _apiOnline  = false;   // true بعد التحقق من الخادم
  let _apiChecked = false;

  function _setToken(t) {
    _apiToken = t;
    if (t) localStorage.setItem('sms_jwt', t);
    else   localStorage.removeItem('sms_jwt');
  }

  async function _api(method, path, body, { silent = false } = {}) {
    try {
      const opts = { method, headers: { 'Content-Type': 'application/json' } };
      if (_apiToken) opts.headers['Authorization'] = 'Bearer ' + _apiToken;
      if (body !== undefined) opts.body = JSON.stringify(body);
      const r = await fetch(API_BASE + path, opts);
      if (r.status === 401) { _setToken(null); return null; }
      if (!r.ok) return null;
      return await r.json();
    } catch {
      if (!silent) _apiOnline = false;
      return null;
    }
  }

  async function _checkBackend(force = false) {
    if (_apiChecked && !force) return _apiOnline;
    _apiChecked = true;
    const r = await _api('GET', '/health', undefined, { silent: true });
    _apiOnline = !!(r?.status === 'ok');
    if (_apiOnline) console.info('[API] خادم SQLite متصل ✓');
    else console.info('[API] خادم SQLite غير متوفر — يعمل محلياً');
    return _apiOnline;
  }

  /* ════════════════════════════════════════════════
     Firebase (اختياري — يُبقى للتوافق)
     ════════════════════════════════════════════════ */
  let _fbApp = null, _fbAuth = null, _fbDb = null;
  let _fbOnline = navigator.onLine;
  let _syncQueue = JSON.parse(localStorage.getItem(LS_KEYS.SYNC_QUEUE) || '[]');

  function _toast(msg, type) { if (window.showToast) showToast(msg, type); }
  window.addEventListener('online',  () => { _fbOnline = true;  _syncPending(); });
  window.addEventListener('offline', () => { _fbOnline = false; });

  async function initFirebase() {
    if (!FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.includes('XXXX')) {
      console.info('Firebase: demo config, skipping.');
      return false;
    }
    try {
      await _waitForFirebase();
      const { initializeApp, getAuth, getDatabase } = window._firebaseModules;
      _fbApp  = initializeApp(FIREBASE_CONFIG);
      _fbAuth = getAuth(_fbApp);
      _fbDb   = getDatabase(_fbApp);
      return true;
    } catch (e) { console.warn('Firebase init failed:', e.message); return false; }
  }
  function _waitForFirebase(ms = 3000) {
    return new Promise((res, rej) => {
      if (window._firebaseModules) return res();
      const t0 = Date.now();
      const check = () => {
        if (window._firebaseModules) return res();
        if (Date.now() - t0 > ms) return rej(new Error('Firebase not loaded'));
        setTimeout(check, 150);
      };
      setTimeout(check, 150);
    });
  }
  function getAuth()     { return _fbAuth; }
  function getFirebase() { return _fbDb; }
  function isOnline()    { return _fbOnline && _fbDb !== null; }
  function isApiOnline() { return _apiOnline; }

  /* ════════════════════════════════════════════════
     LS HELPERS
     ════════════════════════════════════════════════ */
  function lsGet(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  }
  function lsSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); }
    catch(e) {
      console.error('lsSet failed:', key, e);
      if (window.showToast)
        showToast('⚠️ فشل حفظ البيانات — ذاكرة المتصفح ممتلئة. صدّر نسخة احتياطية فوراً', 'error', 10000);
    }
  }
  function lsMerge(key, obj) {
    const curr = lsGet(key) || {};
    lsSet(key, { ...curr, ...obj });
  }

  /* ════════════════════════════════════════════════
     تحميل البيانات من API إلى LocalStorage
     يُستدعى عند بدء التطبيق (مرة واحدة)
     ════════════════════════════════════════════════ */
  async function syncFromApi(uid, role, year) {
    if (!await _checkBackend()) return;

    const [settings, users, classes, subjects, students, grades, violations, exemptions,
           graduates, gradeLocks, examSchedule, schedule, notifs] = await Promise.all([
      _api('GET', '/settings'),
      _api('GET', '/users'),
      _api('GET', '/classes'),
      _api('GET', '/subjects'),
      _api('GET', '/students'),
      _api('GET', `/grades/${year}`),
      _api('GET', '/violations'),
      _api('GET', `/exemptions/${year}`),
      _api('GET', '/graduates'),
      _api('GET', '/grade-locks'),
      _api('GET', `/exam-schedule/${year}`),
      _api('GET', '/schedule'),
      uid ? _api('GET', `/notifications/${uid}`) : Promise.resolve(null),
    ]);

    if (settings) lsSet(LS_KEYS.SETTINGS, settings);
    if (users)    lsSet(LS_KEYS.USERS, users);
    if (classes)  lsSet(LS_KEYS.CLASSES, classes);
    if (subjects) lsSet(LS_KEYS.SUBJECTS, subjects);
    if (students) lsSet(LS_KEYS.STUDENTS, students);
    if (grades)   { const all = lsGet(LS_KEYS.GRADES) || {}; all[year] = grades; lsSet(LS_KEYS.GRADES, all); }
    if (violations) lsSet(LS_KEYS.VIOLATIONS, violations);
    if (exemptions) { const all = lsGet(LS_KEYS.EXEMPTIONS) || {}; all[year] = exemptions; lsSet(LS_KEYS.EXEMPTIONS, all); }
    if (graduates)  lsSet(LS_KEYS.GRADUATES, graduates);
    if (gradeLocks) lsSet(LS_KEYS.GRADE_LOCKS, gradeLocks);
    if (examSchedule) { const all = lsGet(LS_KEYS.EXAM_SCHEDULE) || {}; all[year] = examSchedule; lsSet(LS_KEYS.EXAM_SCHEDULE, all); }
    if (schedule)   lsSet(LS_KEYS.SCHEDULE, schedule);
    if (notifs && uid) { const all = lsGet(LS_KEYS.NOTIFS) || {}; all[uid] = notifs; lsSet(LS_KEYS.NOTIFS, all); }

    console.info('[API] sync from backend complete ✓');
  }

  /* ════════════════════════════════════════════════
     SETTINGS
     ════════════════════════════════════════════════ */
  function getSettings() {
    return lsGet(LS_KEYS.SETTINGS) || { schoolName: APP_NAME, currentYear: getCurrentYear(), logo: '🏫' };
  }
  async function saveSettings(data) {
    lsSet(LS_KEYS.SETTINGS, data);
    if (_apiOnline) await _api('PUT', '/settings', data);
    else await _fbSet(`${DB_ROOT}/settings`, data);
  }
  async function loadSettings() {
    const fb = await _fbGet(`${DB_ROOT}/settings`);
    if (fb) lsSet(LS_KEYS.SETTINGS, fb);
    return getSettings();
  }

  /* ════════════════════════════════════════════════
     USERS
     ════════════════════════════════════════════════ */
  function getUsers() { return lsGet(LS_KEYS.USERS) || {}; }
  function getUser(uid) { return (getUsers())[uid] || null; }

  async function saveUser(uid, data) {
    const users  = getUsers();
    const isNew  = !users[uid];
    users[uid]   = { ...users[uid], ...data };
    lsSet(LS_KEYS.USERS, users);

    if (_apiOnline) {
      if (isNew) await _api('POST', '/users', { id: uid, ...data });
      else       await _api('PUT',  `/users/${uid}`, data);
    } else {
      await _fbSet(`${DB_ROOT}/users/${uid}`, users[uid]);
    }
  }

  async function deleteUser(uid) {
    const users = getUsers();
    delete users[uid];
    lsSet(LS_KEYS.USERS, users);
    if (_apiOnline) await _api('DELETE', `/users/${uid}`);
    else await _fbRemove(`${DB_ROOT}/users/${uid}`);
  }

  async function loadUsers() {
    const fb = await _fbGet(`${DB_ROOT}/users`);
    if (fb) lsSet(LS_KEYS.USERS, fb);
    return getUsers();
  }

  /* ════════════════════════════════════════════════
     STUDENTS
     ════════════════════════════════════════════════ */
  function getStudents() { return lsGet(LS_KEYS.STUDENTS) || {}; }
  function getStudent(id) { return (getStudents())[id] || null; }
  function getStudentsBySection(sectionId) {
    return Object.entries(getStudents())
      .filter(([,s]) => s.sectionId === sectionId || s.section_id === sectionId)
      .map(([id, s]) => ({ id, ...s }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }
  function getStudentsByClass(classId) {
    return Object.entries(getStudents())
      .filter(([,s]) => s.classId === classId || s.class_id === classId)
      .map(([id, s]) => ({ id, ...s }));
  }

  async function saveStudent(id, data) {
    const students = getStudents();
    const isNew    = !students[id];
    students[id]   = { ...students[id], ...data };
    lsSet(LS_KEYS.STUDENTS, students);

    if (_apiOnline) {
      // تحويل camelCase → snake_case للـ API
      const apiData = {
        id,
        name:        data.name,
        class_id:    data.classId  || data.class_id,
        section_id:  data.sectionId || data.section_id,
        parent_uid:  data.parentUID || data.parent_uid,
        gender:      data.gender,
        birth_date:  data.birthDate || data.birth_date,
        enroll_date: data.enrollDate || data.enroll_date,
      };
      if (isNew) await _api('POST', '/students', apiData);
      else       await _api('PUT',  `/students/${id}`, apiData);
    } else {
      await _fbSet(`${DB_ROOT}/students/${id}`, students[id]);
    }
    return isNew;
  }

  async function deleteStudent(id) {
    const students = getStudents();
    delete students[id];
    lsSet(LS_KEYS.STUDENTS, students);
    if (_apiOnline) await _api('DELETE', `/students/${id}`);
    else await _fbRemove(`${DB_ROOT}/students/${id}`);
  }

  async function loadStudents() {
    const fb = await _fbGet(`${DB_ROOT}/students`);
    if (fb) lsSet(LS_KEYS.STUDENTS, fb);
    return getStudents();
  }

  /* ════════════════════════════════════════════════
     CLASSES & SECTIONS
     ════════════════════════════════════════════════ */
  function getClasses() { return lsGet(LS_KEYS.CLASSES) || {}; }
  function getClass(id) { return (getClasses())[id] || null; }
  function getSections(classId) { const c = getClass(classId); return c ? (c.sections || {}) : {}; }
  function getSection(classId, sectionId) { return (getSections(classId))[sectionId] || null; }
  function getAllSections() {
    const result = [];
    Object.entries(getClasses()).forEach(([cid, cls]) => {
      Object.entries(cls.sections || {}).forEach(([sid, sec]) => {
        result.push({ classId: cid, className: cls.name, classLevel: cls.level,
                      sectionId: sid, sectionName: sec.name, teacherId: sec.teacherId || sec.teacher_id });
      });
    });
    return result;
  }

  async function saveClass(id, data) {
    const classes = getClasses();
    const isNew   = !classes[id];
    classes[id]   = { ...classes[id], ...data };
    lsSet(LS_KEYS.CLASSES, classes);
    if (_apiOnline) {
      if (isNew) await _api('POST', '/classes', { id, ...data });
      else       await _api('PUT',  `/classes/${id}`, data);
    } else await _fbSet(`${DB_ROOT}/classes/${id}`, classes[id]);
  }

  async function deleteClass(id) {
    const classes = getClasses();
    delete classes[id];
    lsSet(LS_KEYS.CLASSES, classes);
    if (_apiOnline) await _api('DELETE', `/classes/${id}`);
    else await _fbRemove(`${DB_ROOT}/classes/${id}`);
  }

  async function saveSection(classId, sectionId, data) {
    const classes = getClasses();
    if (!classes[classId]) return;
    if (!classes[classId].sections) classes[classId].sections = {};
    classes[classId].sections[sectionId] = { ...classes[classId].sections[sectionId], ...data };
    lsSet(LS_KEYS.CLASSES, classes);
    if (_apiOnline) {
      await _api('PUT', `/classes/${classId}/sections/${sectionId}`, {
        id: sectionId, name: data.name,
        teacher_id: data.teacherId || data.teacher_id
      });
    } else await _fbSet(`${DB_ROOT}/classes/${classId}/sections/${sectionId}`, classes[classId].sections[sectionId]);
  }

  async function deleteSection(classId, sectionId) {
    const classes = getClasses();
    if (!classes[classId]) return;
    delete classes[classId].sections[sectionId];
    lsSet(LS_KEYS.CLASSES, classes);
    if (_apiOnline) await _api('DELETE', `/classes/${classId}/sections/${sectionId}`);
    else await _fbRemove(`${DB_ROOT}/classes/${classId}/sections/${sectionId}`);
  }

  async function loadClasses() {
    const fb = await _fbGet(`${DB_ROOT}/classes`);
    if (fb) lsSet(LS_KEYS.CLASSES, fb);
    return getClasses();
  }

  /* ════════════════════════════════════════════════
     SUBJECTS
     ════════════════════════════════════════════════ */
  function getSubjects() { return lsGet(LS_KEYS.SUBJECTS) || {}; }
  function getSubject(id) { return (getSubjects())[id] || null; }

  async function saveSubject(id, data) {
    const subjects = getSubjects();
    const isNew    = !subjects[id];
    subjects[id]   = { ...subjects[id], ...data };
    lsSet(LS_KEYS.SUBJECTS, subjects);
    if (_apiOnline) {
      if (isNew) await _api('POST', '/subjects', { id, ...data });
      else       await _api('PUT',  `/subjects/${id}`, data);
    } else await _fbSet(`${DB_ROOT}/subjects/${id}`, subjects[id]);
  }

  async function deleteSubject(id) {
    const subjects = getSubjects();
    delete subjects[id];
    lsSet(LS_KEYS.SUBJECTS, subjects);
    if (_apiOnline) await _api('DELETE', `/subjects/${id}`);
    else await _fbRemove(`${DB_ROOT}/subjects/${id}`);
  }

  async function loadSubjects() {
    const fb = await _fbGet(`${DB_ROOT}/subjects`);
    if (fb) lsSet(LS_KEYS.SUBJECTS, fb);
    return getSubjects();
  }

  /* ════════════════════════════════════════════════
     GRADES
     ════════════════════════════════════════════════ */
  function getGrades(year) { const all = lsGet(LS_KEYS.GRADES) || {}; return all[year] || {}; }
  function getStudentGrades(year, studentId) { return (getGrades(year))[studentId] || {}; }
  function getStudentSubjectGrade(year, studentId, subjectId) { return (getStudentGrades(year, studentId))[subjectId] || {}; }

  async function saveGrade(year, studentId, subjectId, data) {
    const all = lsGet(LS_KEYS.GRADES) || {};
    if (!all[year]) all[year] = {};
    if (!all[year][studentId]) all[year][studentId] = {};
    all[year][studentId][subjectId] = { ...all[year][studentId][subjectId], ...data };
    lsSet(LS_KEYS.GRADES, all);
    if (_apiOnline) await _api('PUT', `/grades/${year}/${studentId}/${subjectId}`, data);
    else await _fbSet(`${DB_ROOT}/grades/${year}/${studentId}/${subjectId}`, all[year][studentId][subjectId]);
  }

  async function loadGrades(year) {
    const fb = await _fbGet(`${DB_ROOT}/grades/${year}`);
    if (fb) { const all = lsGet(LS_KEYS.GRADES) || {}; all[year] = fb; lsSet(LS_KEYS.GRADES, all); }
    return getGrades(year);
  }

  /* ════════════════════════════════════════════════
     ATTENDANCE
     ════════════════════════════════════════════════ */
  function getAttendance(year, date, sectionId) {
    const all = lsGet(LS_KEYS.ATTENDANCE) || {};
    return (all[year]?.[date]?.[sectionId]) || {};
  }

  async function saveAttendance(year, date, sectionId, studentId, status) {
    const all = lsGet(LS_KEYS.ATTENDANCE) || {};
    if (!all[year]) all[year] = {};
    if (!all[year][date]) all[year][date] = {};
    if (!all[year][date][sectionId]) all[year][date][sectionId] = {};
    all[year][date][sectionId][studentId] = status;
    lsSet(LS_KEYS.ATTENDANCE, all);
    if (_apiOnline) await _api('PUT', `/attendance/${year}/${date}/${sectionId}`, { [studentId]: status });
    else await _fbSet(`${DB_ROOT}/attendance/${year}/${date}/${sectionId}/${studentId}`, status);
  }

  async function saveBulkAttendance(year, date, sectionId, records) {
    const all = lsGet(LS_KEYS.ATTENDANCE) || {};
    if (!all[year]) all[year] = {};
    if (!all[year][date]) all[year][date] = {};
    all[year][date][sectionId] = { ...all[year][date][sectionId], ...records };
    lsSet(LS_KEYS.ATTENDANCE, all);
    if (_apiOnline) await _api('PUT', `/attendance/${year}/${date}/${sectionId}`, records);
    else await _fbSet(`${DB_ROOT}/attendance/${year}/${date}/${sectionId}`, all[year][date][sectionId]);
  }

  function getStudentAttendance(year, studentId, sectionId) {
    const all = lsGet(LS_KEYS.ATTENDANCE) || {};
    const yearData = all[year] || {};
    const result = {};
    Object.entries(yearData).forEach(([date, sections]) => {
      if (sections[sectionId]?.[studentId]) result[date] = sections[sectionId][studentId];
    });
    return result;
  }

  async function loadAttendance(year) {
    const fb = await _fbGet(`${DB_ROOT}/attendance/${year}`);
    if (fb) { const all = lsGet(LS_KEYS.ATTENDANCE) || {}; all[year] = fb; lsSet(LS_KEYS.ATTENDANCE, all); }
  }

  /* ════════════════════════════════════════════════
     NOTIFICATIONS
     ════════════════════════════════════════════════ */
  function getNotifs(uid) { const all = lsGet(LS_KEYS.NOTIFS) || {}; return all[uid] || {}; }

  async function sendNotif(uid, message) {
    const all = lsGet(LS_KEYS.NOTIFS) || {};
    if (!all[uid]) all[uid] = {};
    const id = genId('n');
    const notif = { message, date: new Date().toISOString(), read: false };
    all[uid][id] = notif;
    lsSet(LS_KEYS.NOTIFS, all);
    if (_apiOnline) await _api('POST', `/notifications/${uid}`, { id, message });
    else await _fbSet(`${DB_ROOT}/notifications/${uid}/${id}`, notif);
  }

  async function markNotifRead(uid, notifId) {
    const all = lsGet(LS_KEYS.NOTIFS) || {};
    if (all[uid]?.[notifId]) {
      all[uid][notifId].read = true;
      lsSet(LS_KEYS.NOTIFS, all);
      if (_apiOnline) await _api('PUT', `/notifications/${uid}/${notifId}/read`);
      else await _fbSet(`${DB_ROOT}/notifications/${uid}/${notifId}/read`, true);
    }
  }

  async function loadNotifs(uid) {
    const fb = await _fbGet(`${DB_ROOT}/notifications/${uid}`);
    if (fb) { const all = lsGet(LS_KEYS.NOTIFS) || {}; all[uid] = fb; lsSet(LS_KEYS.NOTIFS, all); }
    return getNotifs(uid);
  }

  /* ════════════════════════════════════════════════
     SCHEDULE
     ════════════════════════════════════════════════ */
  function getSchedule(sectionId) { const all = lsGet(LS_KEYS.SCHEDULE) || {}; return all[sectionId] || {}; }

  async function saveScheduleCell(sectionId, day, period, subjectId, teacherId) {
    const all = lsGet(LS_KEYS.SCHEDULE) || {};
    if (!all[sectionId]) all[sectionId] = {};
    const key = `${day}_${period}`;
    if (subjectId) all[sectionId][key] = { subjectId, teacherId };
    else delete all[sectionId][key];
    lsSet(LS_KEYS.SCHEDULE, all);
    if (_apiOnline) await _api('PUT', `/schedule/${sectionId}/${day}/${period}`, { subjectId, teacherId });
  }

  function clearSchedule(sectionId) {
    const all = lsGet(LS_KEYS.SCHEDULE) || {};
    delete all[sectionId];
    lsSet(LS_KEYS.SCHEDULE, all);
    if (_apiOnline) _api('DELETE', `/schedule/${sectionId}`);
  }

  function saveFullSchedule(data) {
    const all = lsGet(LS_KEYS.SCHEDULE) || {};
    Object.assign(all, data);
    lsSet(LS_KEYS.SCHEDULE, all);
    if (_apiOnline) _api('PUT', '/schedule', data);
  }

  /* ════════════════════════════════════════════════
     TEACHER ATTENDANCE
     ════════════════════════════════════════════════ */
  function getTeacherAttendance(year, date) {
    const all = lsGet(LS_KEYS.TEACHER_ATT) || {};
    return (all[year]?.[date]) || {};
  }

  async function saveTeacherAttendance(year, date, records) {
    const all = lsGet(LS_KEYS.TEACHER_ATT) || {};
    if (!all[year]) all[year] = {};
    all[year][date] = { ...(all[year][date] || {}), ...records };
    lsSet(LS_KEYS.TEACHER_ATT, all);
    if (_apiOnline) await _api('PUT', `/teacher-att/${year}/${date}`, records);
  }

  function getTeacherMonthlyAtt(year, teacherId) {
    const all = lsGet(LS_KEYS.TEACHER_ATT) || {};
    const yearData = all[year] || {};
    const result = {};
    Object.entries(yearData).forEach(([date, records]) => {
      if (records[teacherId]) result[date] = records[teacherId];
    });
    return result;
  }

  /* ════════════════════════════════════════════════
     EXEMPTIONS
     ════════════════════════════════════════════════ */
  function getExemptions(year) { const all = lsGet(LS_KEYS.EXEMPTIONS) || {}; return all[year] || {}; }

  async function saveExemption(year, id, data) {
    const all = lsGet(LS_KEYS.EXEMPTIONS) || {};
    if (!all[year]) all[year] = {};
    all[year][id] = { ...all[year][id], ...data };
    lsSet(LS_KEYS.EXEMPTIONS, all);
    if (_apiOnline) await _api('POST', `/exemptions/${year}`, { id, ...data });
  }

  async function deleteExemption(year, id) {
    const all = lsGet(LS_KEYS.EXEMPTIONS) || {};
    if (all[year]) { delete all[year][id]; lsSet(LS_KEYS.EXEMPTIONS, all); }
    if (_apiOnline) await _api('DELETE', `/exemptions/${year}/${id}`);
  }

  /* ════════════════════════════════════════════════
     GRADUATES
     ════════════════════════════════════════════════ */
  function getGraduates() { return lsGet(LS_KEYS.GRADUATES) || {}; }

  function saveGraduatesYear(year, yearData) {
    const all = lsGet(LS_KEYS.GRADUATES) || {};
    if (!all[year]) all[year] = yearData;
    else { Object.assign(all[year].sections, yearData.sections || {}); all[year].subjects = yearData.subjects || all[year].subjects; }
    lsSet(LS_KEYS.GRADUATES, all);
    if (_apiOnline) _api('POST', '/graduates', { year, yearData });
  }

  /* ════════════════════════════════════════════════
     GRADE LOCKS
     ════════════════════════════════════════════════ */
  function _lockKey(year, sectionId, subjectId) { return `${year}||${sectionId}||${subjectId}`; }

  function getGradeLocks() {
    const raw = lsGet(LS_KEYS.GRADE_LOCKS) || {};
    let dirty = false;
    for (const key of Object.keys(raw)) {
      if (raw[key].fields && !raw[key].students) { delete raw[key]; dirty = true; }
    }
    if (dirty) lsSet(LS_KEYS.GRADE_LOCKS, raw);
    return raw;
  }

  function getStudentLockedFields(year, sectionId, subjectId, studentId) {
    return getGradeLocks()[_lockKey(year, sectionId, subjectId)]?.students?.[studentId]?.fields || [];
  }

  function lockStudentFields(year, sectionId, subjectId, studentId, fields, teacherName) {
    const locks = getGradeLocks();
    const key   = _lockKey(year, sectionId, subjectId);
    if (!locks[key] || !locks[key].students)
      locks[key] = { teacherName: locks[key]?.teacherName || teacherName || '', students: {} };
    if (teacherName) locks[key].teacherName = teacherName;
    const existing = locks[key].students[studentId]?.fields || [];
    locks[key].students[studentId] = { fields: [...new Set([...existing, ...fields])], lockedAt: new Date().toISOString() };
    lsSet(LS_KEYS.GRADE_LOCKS, locks);
    if (_apiOnline) _api('PUT', `/grade-locks/${year}/${sectionId}/${subjectId}/${studentId}`, { fields, teacherName });
  }

  function unlockStudentFields(year, sectionId, subjectId, studentId, fields) {
    const locks = getGradeLocks();
    const key   = _lockKey(year, sectionId, subjectId);
    if (!locks[key]?.students?.[studentId]) return;
    if (!fields || !fields.length) delete locks[key].students[studentId];
    else {
      locks[key].students[studentId].fields = locks[key].students[studentId].fields.filter(f => !fields.includes(f));
      if (!locks[key].students[studentId].fields.length) delete locks[key].students[studentId];
    }
    if (!Object.keys(locks[key].students).length) delete locks[key];
    lsSet(LS_KEYS.GRADE_LOCKS, locks);
    if (_apiOnline) _api('DELETE', `/grade-locks/${year}/${sectionId}/${subjectId}/${studentId}`, fields?.length ? { fields } : {});
  }

  function unlockSectionSubject(year, sectionId, subjectId) {
    const locks = getGradeLocks();
    delete locks[_lockKey(year, sectionId, subjectId)];
    lsSet(LS_KEYS.GRADE_LOCKS, locks);
    if (_apiOnline) _api('DELETE', `/grade-locks/${year}/${sectionId}/${subjectId}`);
  }

  function getSectionLocks(year, sectionId, subjectId) {
    return getGradeLocks()[_lockKey(year, sectionId, subjectId)] || { students: {}, teacherName: '' };
  }

  // دوال قديمة للتوافق
  function getLockedFields() { return []; }
  function lockGradeFields() {}
  function unlockGradeFields() {}

  /* ════════════════════════════════════════════════
     VIOLATIONS
     ════════════════════════════════════════════════ */
  function getViolations(studentId) {
    const all = lsGet(LS_KEYS.VIOLATIONS) || {};
    return studentId ? (all[studentId] || {}) : all;
  }

  async function saveViolation(studentId, data) {
    const all = lsGet(LS_KEYS.VIOLATIONS) || {};
    if (!all[studentId]) all[studentId] = {};
    const id = data.id || genId('vio');
    all[studentId][id] = { ...data, id, studentId };
    lsSet(LS_KEYS.VIOLATIONS, all);
    if (_apiOnline) await _api('POST', '/violations', { ...data, id, student_id: studentId });
    return id;
  }

  function deleteViolation(studentId, id) {
    const all = lsGet(LS_KEYS.VIOLATIONS) || {};
    if (all[studentId]) delete all[studentId][id];
    lsSet(LS_KEYS.VIOLATIONS, all);
    if (_apiOnline) _api('DELETE', `/violations/${id}`);
  }

  /* ════════════════════════════════════════════════
     EXAM SCHEDULE
     ════════════════════════════════════════════════ */
  function getExamSchedule(year) { const all = lsGet(LS_KEYS.EXAM_SCHEDULE) || {}; return all[year] || {}; }

  async function saveExam(year, data) {
    const all = lsGet(LS_KEYS.EXAM_SCHEDULE) || {};
    if (!all[year]) all[year] = {};
    const id = data.id || genId('exam');
    all[year][id] = { ...data, id };
    lsSet(LS_KEYS.EXAM_SCHEDULE, all);
    if (_apiOnline) await _api('POST', `/exam-schedule/${year}`, { ...data, id });
    return id;
  }

  function deleteExam(year, id) {
    const all = lsGet(LS_KEYS.EXAM_SCHEDULE) || {};
    if (all[year]) delete all[year][id];
    lsSet(LS_KEYS.EXAM_SCHEDULE, all);
    if (_apiOnline) _api('DELETE', `/exam-schedule/${year}/${id}`);
  }

  /* ════════════════════════════════════════════════
     BACKUP & RESTORE
     ════════════════════════════════════════════════ */
  function exportBackup() {
    const backup = { version: '1.0', app: APP_NAME, date: new Date().toISOString(), data: {} };
    Object.entries(LS_KEYS).forEach(([, key]) => {
      const val = lsGet(key);
      if (val !== null) backup.data[key] = val;
    });
    return backup;
  }

  function importBackup(backup) {
    if (!backup?.data || !backup?.version) throw new Error('ملف النسخة الاحتياطية غير صالح');
    const knownKeys = Object.values(LS_KEYS);
    const skipKeys  = [LS_KEYS.USER, LS_KEYS.SYNC_QUEUE];
    let count = 0;
    Object.entries(backup.data).forEach(([key, val]) => {
      if (knownKeys.includes(key) && !skipKeys.includes(key)) { lsSet(key, val); count++; }
    });
    return count;
  }

  /* ════════════════════════════════════════════════
     FIREBASE WRAPPERS
     ════════════════════════════════════════════════ */
  async function _fbSet(path, data) {
    if (!isOnline()) { _addToQueue('set', path, data); return; }
    try { const { ref, set } = window._firebaseModules; await set(ref(_fbDb, path), data); }
    catch(e) { console.warn('fbSet:', e.message); _addToQueue('set', path, data); }
  }
  async function _fbGet(path) {
    if (!isOnline()) return null;
    try { const { ref, get } = window._firebaseModules; const s = await get(ref(_fbDb, path)); return s.exists() ? s.val() : null; }
    catch { return null; }
  }
  async function _fbRemove(path) {
    if (!isOnline()) { _addToQueue('remove', path, null); return; }
    try { const { ref, remove } = window._firebaseModules; await remove(ref(_fbDb, path)); }
    catch(e) { _addToQueue('remove', path, null); }
  }

  /* ════════════════════════════════════════════════
     SYNC QUEUE
     ════════════════════════════════════════════════ */
  function _addToQueue(op, path, data) {
    if (_syncQueue.length >= 300) { console.warn('[SyncQueue] ممتلئ، حذف أقدم 50'); _syncQueue.splice(0, 50); }
    _syncQueue.push({ op, path, data, ts: Date.now() });
    lsSet(LS_KEYS.SYNC_QUEUE, _syncQueue);
  }
  async function _syncPending() {
    if (!isOnline() || !_syncQueue.length) return;
    const queue = [..._syncQueue];
    _syncQueue = [];
    lsSet(LS_KEYS.SYNC_QUEUE, []);
    for (const item of queue) {
      try {
        if (item.op === 'set')    await _fbSet(item.path, item.data);
        if (item.op === 'remove') await _fbRemove(item.path);
      } catch { _addToQueue(item.op, item.path, item.data); }
    }
    if (queue.length) _toast(`تم تزامن ${queue.length} عملية`, 'success');
  }

  async function syncAll(uid, role) {
    const year = getCurrentYear();
    if (_apiOnline) return syncFromApi(uid, role, year);
    await Promise.all([loadSettings(), loadUsers(), loadStudents(), loadClasses(),
                       loadSubjects(), loadGrades(year), loadAttendance(year), loadNotifs(uid)]);
  }

  /* ════════════════════════════════════════════════
     تسجيل الدخول عبر API
     ════════════════════════════════════════════════ */
  async function apiLogin(email, password) {
    if (!await _checkBackend()) return null;
    // استخدم fetch مباشرة لالتقاط رسالة الخطأ من 401
    try {
      const resp = await fetch(API_BASE + '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.token) {
        _setToken(data.token);
        localStorage.setItem('sms_jwt_refresh', data.refresh || '');
        _apiOnline = true;
        return data;
      }
      // الخادم يعمل لكن الطلب مرفوض — أعد رسالة الخطأ مهما كان الكود
      if (!resp.ok) return { apiError: data?.error || 'بيانات الدخول غير صحيحة' };
    } catch { /* الخادم غير متاح */ }
    return null;
  }

  async function apiRefreshToken() {
    const refresh = localStorage.getItem('sms_jwt_refresh');
    if (!refresh) return false;
    const r = await _api('POST', '/auth/refresh', { refresh });
    if (r?.token) { _setToken(r.token); return true; }
    return false;
  }

  /* ════════════════════════════════════════════════
     تشفير كلمات المرور — SHA-256 + salt
     ════════════════════════════════════════════════ */
  async function hashPass(password) {
    if (!password) return '';
    try {
      const enc = new TextEncoder();
      const buf = await crypto.subtle.digest('SHA-256', enc.encode('sms§2025§iraq§' + password));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch { return 'P:' + password; }
  }

  function isHashed(pass) { return typeof pass === 'string' && /^[0-9a-f]{64}$/.test(pass); }

  async function verifyPass(input, stored) {
    if (!stored || !input) return false;
    if (isHashed(stored)) return (await hashPass(input)) === stored;
    if (typeof stored === 'string' && stored.startsWith('P:')) return input === stored.slice(2);
    return input === stored;
  }

  /* ════════════════════════════════════════════════
     EXPOSE
     ════════════════════════════════════════════════ */
  return {
    // API / Backend
    initFirebase, getAuth, getFirebase, isOnline, isApiOnline,
    syncAll, syncFromApi, checkBackend: _checkBackend,
    apiLogin, apiRefreshToken, _api, _setToken,
    // Settings
    getSettings, saveSettings,
    // Users
    getUsers, getUser, saveUser, deleteUser,
    // Students
    getStudents, getStudent, getStudentsBySection, getStudentsByClass,
    saveStudent, deleteStudent,
    // Classes
    getClasses, getClass, getSections, getSection, getAllSections,
    saveClass, deleteClass, saveSection, deleteSection,
    // Subjects
    getSubjects, getSubject, saveSubject, deleteSubject,
    // Grades
    getGrades, getStudentGrades, getStudentSubjectGrade, saveGrade,
    // Attendance
    getAttendance, saveAttendance, saveBulkAttendance, getStudentAttendance,
    // Notifications
    getNotifs, sendNotif, markNotifRead,
    // Schedule
    getSchedule, saveScheduleCell, clearSchedule, saveFullSchedule,
    // Teacher Attendance
    getTeacherAttendance, saveTeacherAttendance, getTeacherMonthlyAtt,
    // Exemptions
    getExemptions, saveExemption, deleteExemption,
    // Graduates
    getGraduates, saveGraduatesYear,
    // Grade Locks
    getGradeLocks, getStudentLockedFields, lockStudentFields,
    unlockStudentFields, unlockSectionSubject, getSectionLocks,
    getLockedFields, lockGradeFields, unlockGradeFields,
    // Violations
    getViolations, saveViolation, deleteViolation,
    // Exam Schedule
    getExamSchedule, saveExam, deleteExam,
    // Backup
    exportBackup, importBackup,
    // Password security
    hashPass, isHashed, verifyPass,
    // LS raw
    lsGet, lsSet
  };
})();
