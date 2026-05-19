/* ===================================================
   auth.js - المصادقة وإدارة الجلسات والصلاحيات
   =================================================== */

const Auth = (() => {

  let _currentUser = null;  // { uid, email, name, role, ... }

  /* ====================================================
     تهيئة: مراقبة حالة المصادقة
     ==================================================== */
  async function init() {
    // استعادة الجلسة المحلية فوراً
    const saved = DB.lsGet(LS_KEYS.USER);
    if (saved && saved.uid && saved.role) {
      let _sIds = saved.subjectIds || (saved.subjectId ? [saved.subjectId] : []);
      // إذا كان مدرساً ولا توجد مواد محفوظة → اجلبها من قاعدة البيانات
      if (!_sIds.length && saved.role === ROLES.TEACHER) {
        const profile = DB.getUser(saved.uid) || {};
        _sIds = profile.subjectIds || (profile.subjectId ? [profile.subjectId] : []);
      }
      _currentUser = { ...saved, subjectIds: _sIds, subjectId: _sIds[0] || null };
      DB.lsSet(LS_KEYS.USER, _currentUser);
      // تأكد من اكتمال البيانات التجريبية عند استعادة جلسة حساب تجريبي
      if (_currentUser.uid && _currentUser.uid.startsWith("demo-")) _ensureDemoData();
      return _currentUser;
    }

    // إن لم توجد جلسة وFirebase جاهز → انتظره
    try {
      const firebaseAuth = DB.getAuth();
      if (!firebaseAuth || !window._firebaseModules) return null;

      return await new Promise((resolve) => {
        const { onAuthStateChanged } = window._firebaseModules;
        const unsub = onAuthStateChanged(firebaseAuth, async (fbUser) => {
          unsub(); // فك الاشتراك بعد أول رد
          if (fbUser) {
            const profile = DB.getUser(fbUser.uid) || {};
            const _initSubIds = profile.subjectIds || (profile.subjectId ? [profile.subjectId] : []);
            _currentUser = {
              uid: fbUser.uid, email: fbUser.email,
              name: profile.name || fbUser.email,
              role: profile.role || ROLES.PARENT,
              phone: profile.phone || "",
              subjectIds: _initSubIds, subjectId: _initSubIds[0] || null,
              sectionIds: profile.sectionIds || [],
              studentId: profile.studentId || null,
            };
            DB.lsSet(LS_KEYS.USER, _currentUser);
            resolve(_currentUser);
          } else {
            resolve(null);
          }
        });
      });
    } catch(e) {
      console.warn("Auth.init Firebase error:", e.message);
      return null;
    }
  }

  /* ====================================================
     تسجيل الدخول
     ==================================================== */
  async function login(email, password) {
    // ---- الحسابات التجريبية (احتياط إذا لم يكن الخادم متاحاً) ----
    const DEMO_ACCOUNTS = {
      "admin@school.iq":      { uid:"demo-admin",      name:"أحمد الحسيني",    role:"admin",      password:"admin123" },
      "supervisor@school.iq": { uid:"demo-supervisor", name:"كريم عبد الله",   role:"supervisor", password:"super123" },
      "teacher@school.iq":    { uid:"demo-teacher",    name:"محمد علي كاظم",   role:"teacher",    password:"teacher123",
        subjectIds:["sub1"], sectionIds:["sec1","sec2"] },
      "parent@school.iq":     { uid:"demo-parent",     name:"علي حسن جاسم",    role:"parent",     password:"parent123",
        studentId:"stu1" },
    };

    // ---- محاولة تسجيل الدخول عبر الخادم المحلي (SQLite) — الأولوية الأولى ----
    const apiResult = await DB.apiLogin(email, password);
    // الخادم يعمل لكن بيانات الدخول خاطئة — أوقف فقط إذا لم يكن حساباً تجريبياً
    if (apiResult?.apiError && !DEMO_ACCOUNTS[email.toLowerCase()]) {
      return { ok: false, error: apiResult.apiError };
    }
    if (apiResult?.user) {
      const apiUser   = apiResult.user;
      const _aSubIds  = apiUser.subject_ids || apiUser.subjectIds || [];
      const _aSecIds  = apiUser.section_ids || apiUser.sectionIds || [];
      _currentUser = {
        uid:        apiUser.id,
        email:      apiUser.email,
        name:       (apiUser.name && !/^\?+$/.test(apiUser.name)) ? apiUser.name : apiUser.email.split('@')[0],
        role:       apiUser.role,
        phone:      apiUser.phone || '',
        subjectIds: _aSubIds, subjectId: _aSubIds[0] || null,
        sectionIds: _aSecIds,
        studentId:  apiUser.student_id || apiUser.studentId || null,
      };
      DB.lsSet(LS_KEYS.USER, _currentUser);
      // مزامنة البيانات من الخادم
      DB.syncFromApi(_currentUser.uid, _currentUser.role, getCurrentYear());
      return { ok: true, user: _currentUser };
    }

    // ---- وضع تجريبي: الخادم غير متاح — fallback للحسابات التجريبية ----
    const demo = DEMO_ACCOUNTS[email.toLowerCase()];
    if (demo) {
      if (demo.password !== password) return { ok: false, error: "كلمة المرور غير صحيحة" };
      const _dSubIds = demo.subjectIds || (demo.subjectId ? [demo.subjectId] : []);
      _currentUser = { uid:demo.uid, email, name:demo.name, role:demo.role,
        subjectIds:_dSubIds, subjectId:_dSubIds[0]||null,
        sectionIds:demo.sectionIds||[], studentId:demo.studentId||null };
      DB.lsSet(LS_KEYS.USER, _currentUser);
      _ensureDemoData();
      return { ok:true, user:_currentUser };
    }

    // ---- تحقق من حسابات LocalStorage (offline) ----
    const localUsers = DB.getUsers();
    let localEntry = null;
    for (const [uid2, u2] of Object.entries(localUsers)) {
      if (u2.email === email && await DB.verifyPass(password, u2._pass)) {
        // ترقية تلقائية من plaintext إلى SHA-256
        if (!DB.isHashed(u2._pass)) {
          const hashed = await DB.hashPass(password);
          const allU = DB.getUsers();
          if (allU[uid2]) { allU[uid2]._pass = hashed; DB.lsSet(LS_KEYS.USERS, allU); }
        }
        localEntry = [uid2, u2];
        break;
      }
    }
    if (localEntry) {
      const [uid, profile] = localEntry;
      const _lSubIds = profile.subjectIds || (profile.subjectId ? [profile.subjectId] : []);
      _currentUser = { uid, email, name:profile.name, role:profile.role,
        subjectIds:_lSubIds, subjectId:_lSubIds[0]||null,
        sectionIds:profile.sectionIds||[], studentId:profile.studentId||null };
      DB.lsSet(LS_KEYS.USER, _currentUser);
      return { ok:true, user:_currentUser };
    }

    // محاولة Firebase
    if (DB.isOnline()) {
      try {
        const { signInWithEmailAndPassword } = window._firebaseModules;
        const cred = await signInWithEmailAndPassword(DB.getAuth(), email, password);
        const uid = cred.user.uid;
        // انتظر تحميل الملف الشخصي
        await DB.loadUsers();
        const profile = DB.getUser(uid) || {};
        const _fbSubIds = profile.subjectIds || (profile.subjectId ? [profile.subjectId] : []);
        _currentUser = {
          uid, email: cred.user.email,
          name: profile.name || email,
          role: profile.role || ROLES.PARENT,
          phone: profile.phone || "",
          subjectIds: _fbSubIds, subjectId: _fbSubIds[0] || null,
          sectionIds: profile.sectionIds || [],
          studentId: profile.studentId || null,
        };
        DB.lsSet(LS_KEYS.USER, _currentUser);
        return { ok: true, user: _currentUser };
      } catch(e) {
        return { ok: false, error: _mapFirebaseError(e.code) };
      }
    } else {
      // وضع Offline: تحقق من البيانات المحلية (البريد + كلمة المرور معاً)
      const users = DB.getUsers();
      let entry = null;
      for (const [uid2, u2] of Object.entries(users)) {
        if (u2.email === email && await DB.verifyPass(password, u2._pass)) {
          if (!DB.isHashed(u2._pass)) {
            const hashed = await DB.hashPass(password);
            const allU = DB.getUsers();
            if (allU[uid2]) { allU[uid2]._pass = hashed; DB.lsSet(LS_KEYS.USERS, allU); }
          }
          entry = [uid2, u2];
          break;
        }
      }
      if (entry) {
        const [uid, profile] = entry;
        const _offSubIds = profile.subjectIds || (profile.subjectId ? [profile.subjectId] : []);
        _currentUser = { uid, email, name: profile.name, role: profile.role,
          subjectIds: _offSubIds, subjectId: _offSubIds[0] || null,
          sectionIds: profile.sectionIds || [], studentId: profile.studentId || null };
        DB.lsSet(LS_KEYS.USER, _currentUser);
        return { ok: true, user: _currentUser };
      }
      // البريد موجود لكن كلمة المرور خاطئة
      const emailExists = Object.values(users).some(u => u.email === email);
      return { ok: false, error: emailExists ? "كلمة المرور غير صحيحة" : "لا يوجد اتصال بالإنترنت ولا بيانات محلية" };
    }
  }

  /* ====================================================
     تسجيل الخروج
     ==================================================== */
  async function logout() {
    try {
      if (DB.isOnline()) {
        const { signOut } = window._firebaseModules;
        await signOut(DB.getAuth());
      }
    } catch(e) { console.warn("logout error:", e); }
    _currentUser = null;
    DB.lsSet(LS_KEYS.USER, null);
  }

  /* ====================================================
     بيانات تجريبية
     ==================================================== */
  function _ensureDemoData() {
    const users = DB.getUsers();

    // تصحيح subjectIds لمدرسي الديمو في حال كانت مفقودة (حتى لو البيانات موجودة)
    const _demoTeachers = {
      "demo-teacher":  { subjectIds:["sub1"], sectionIds:["sec1","sec2"] },
      "demo-teacher2": { subjectIds:["sub2"], sectionIds:["sec1"] },
    };
    if (_currentUser && _demoTeachers[_currentUser.uid]) {
      const _dt = _demoTeachers[_currentUser.uid];
      if (!_currentUser.subjectIds?.length) {
        _currentUser.subjectIds = _dt.subjectIds;
        _currentUser.subjectId  = _dt.subjectIds[0];
        _currentUser.sectionIds = _currentUser.sectionIds?.length ? _currentUser.sectionIds : _dt.sectionIds;
        DB.lsSet(LS_KEYS.USER, _currentUser);
      }
    }

    // تأكد من وجود جدول امتحانات للسنة الحالية (حتى لو البيانات الأخرى موجودة)
    const _yr2       = getCurrentYear();
    const _allExams  = DB.lsGet(LS_KEYS.EXAM_SCHEDULE) || {};
    const _yearExams = _allExams[_yr2] || {};
    if (Object.keys(_yearExams).length === 0) {
      const _eb = new Date(); _eb.setDate(_eb.getDate() + 3);
      const _ed = (off) => { const d=new Date(_eb); d.setDate(d.getDate()+off); return d.toISOString().split("T")[0]; };
      _allExams[_yr2] = {
        "exam1": { id:"exam1", term:"الفصل الثاني", classId:"cls1", subjectId:"sub1", date:_ed(0), startTime:"09:00", endTime:"11:00", hall:"قاعة 1",  notes:"" },
        "exam2": { id:"exam2", term:"الفصل الثاني", classId:"cls1", subjectId:"sub2", date:_ed(1), startTime:"09:00", endTime:"11:00", hall:"قاعة 2",  notes:"" },
        "exam3": { id:"exam3", term:"الفصل الثاني", classId:"cls2", subjectId:"sub3", date:_ed(2), startTime:"10:00", endTime:"12:00", hall:"قاعة 1",  notes:"" },
        "exam4": { id:"exam4", term:"الفصل الثاني", classId:"cls1", subjectId:"sub3", date:_ed(3), startTime:"09:00", endTime:"11:00", hall:"قاعة 3",  notes:"" },
        "exam5": { id:"exam5", term:"الفصل الثاني", classId:"cls3", subjectId:"sub1", date:_ed(5), startTime:"09:00", endTime:"11:00", hall:"قاعة 1",  notes:"مراجعة قبل الامتحان" },
        "exam6": { id:"exam6", term:"الفصل الثاني", classId:"cls1", subjectId:"sub4", date:_ed(7), startTime:"09:00", endTime:"11:00", hall:"قاعة 2",  notes:"" },
        "exam7": { id:"exam7", term:"الفصل الثاني", classId:"cls2", subjectId:"sub5", date:_ed(8), startTime:"10:00", endTime:"12:00", hall:"قاعة 4",  notes:"" },
      };
      DB.lsSet(LS_KEYS.EXAM_SCHEDULE, _allExams);
    }

    if (Object.keys(users).length > 0) return; // بقية البيانات موجودة مسبقاً

    // مستخدمون
    const usersData = {
      "demo-admin":   { name:"أحمد الحسيني",   email:"admin@school.iq",   role:"admin",   phone:"07701234567" },
      "demo-teacher": { name:"محمد علي كاظم",  email:"teacher@school.iq", role:"teacher", phone:"07709876543", subjectIds:["sub1"], sectionIds:["sec1","sec2"] },
      "demo-teacher2":{ name:"سارة حسين علي",  email:"teacher2@school.iq",role:"teacher", phone:"07712345678", subjectIds:["sub2"], sectionIds:["sec1"] },
      "demo-parent":  { name:"علي حسن جاسم",   email:"parent@school.iq",  role:"parent",  phone:"07751234567", studentId:"stu1" },
      "demo-parent2": { name:"فاطمة محمد",      email:"parent2@school.iq", role:"parent",  phone:"07761234567", studentId:"stu4" },
    };
    DB.lsSet(LS_KEYS.USERS, usersData);

    // الصفوف والشعب
    const classes = {
      "cls1": { name:"الأول متوسط",  level:"متوسطة",  sections:{ "sec1":{ name:"أ", teacherId:"demo-teacher" }, "sec2":{ name:"ب", teacherId:"demo-teacher" } } },
      "cls2": { name:"الثاني متوسط", level:"متوسطة",  sections:{ "sec3":{ name:"أ", teacherId:"demo-teacher2" } } },
      "cls3": { name:"الأول إعدادي", level:"إعدادية", sections:{ "sec4":{ name:"أ", teacherId:"demo-teacher" } } },
    };
    DB.lsSet(LS_KEYS.CLASSES, classes);

    // المواد
    const subjects = {
      "sub1": { name:"الرياضيات",  teacherId:"demo-teacher"  },
      "sub2": { name:"العلوم",     teacherId:"demo-teacher2" },
      "sub3": { name:"اللغة العربية", teacherId:"demo-teacher" },
      "sub4": { name:"اللغة الإنجليزية", teacherId:"demo-teacher2" },
      "sub5": { name:"التربية الإسلامية", teacherId:"demo-teacher" },
    };
    DB.lsSet(LS_KEYS.SUBJECTS, subjects);

    // الطلاب
    const students = {
      "stu1": { name:"علي أحمد محمد",      classId:"cls1", sectionId:"sec1", parentUID:"demo-parent",  gender:"ذكر",  birthDate:"2010-05-15", enrollDate:"2024-09-01" },
      "stu2": { name:"زهراء حسين كريم",    classId:"cls1", sectionId:"sec1", parentUID:"",             gender:"أنثى", birthDate:"2010-08-20", enrollDate:"2024-09-01" },
      "stu3": { name:"محمد عمر جاسم",      classId:"cls1", sectionId:"sec1", parentUID:"",             gender:"ذكر",  birthDate:"2010-03-10", enrollDate:"2024-09-01" },
      "stu4": { name:"مريم علي صالح",      classId:"cls1", sectionId:"sec2", parentUID:"demo-parent2", gender:"أنثى", birthDate:"2010-11-25", enrollDate:"2024-09-01" },
      "stu5": { name:"أحمد سعد طارق",      classId:"cls1", sectionId:"sec2", parentUID:"",             gender:"ذكر",  birthDate:"2010-07-08", enrollDate:"2024-09-01" },
      "stu6": { name:"سجاد عباس فليح",     classId:"cls2", sectionId:"sec3", parentUID:"",             gender:"ذكر",  birthDate:"2009-04-12", enrollDate:"2024-09-01" },
      "stu7": { name:"نور محمد حسين",      classId:"cls3", sectionId:"sec4", parentUID:"",             gender:"أنثى", birthDate:"2008-09-30", enrollDate:"2024-09-01" },
    };
    DB.lsSet(LS_KEYS.STUDENTS, students);

    // درجات تجريبية — كل حقل من 100
    // السنوي = ceil( (ceil((م1+م2)/2) + نصف + ceil((م3+م4)/2)) / 3 )
    const yr = getCurrentYear();
    const g = (m1,m2,mid,m3,m4) =>
      ({ monthly1:m1, monthly2:m2, midterm:mid, monthly3:m3, monthly4:m4 });
    const gradesData = { [yr]: {
      "stu1": { // سنوي تقريبي: رياضيات=80، علوم=74، عربية=87، إنجليزية=61، إسلامية=96
        "sub1": g(78,82,80,76,84),   // ف1=80، نصف=80، ف2=80  → سنوي=80
        "sub2": g(70,76,75,72,74),   // ف1=73، نصف=75، ف2=73  → سنوي=74
        "sub3": g(85,89,87,86,88),   // ف1=87، نصف=87، ف2=87  → سنوي=87
        "sub4": g(58,62,62,60,62),   // ف1=60، نصف=62، ف2=61  → سنوي=61
        "sub5": g(95,97,96,94,98),   // ف1=96، نصف=96، ف2=96  → سنوي=96
      },
      "stu2": { // سنوي: رياضيات=46، علوم=79، عربية=50، إنجليزية=83، إسلامية=73
        "sub1": g(44,46,47,45,47),   // ف1=45، نصف=47، ف2=46  → سنوي=46
        "sub2": g(77,81,79,78,80),   // ف1=79، نصف=79، ف2=79  → سنوي=79
        "sub3": g(48,52,50,49,51),   // ف1=50، نصف=50، ف2=50  → سنوي=50
        "sub4": g(81,85,83,82,84),   // ف1=83، نصف=83، ف2=83  → سنوي=83
        "sub5": g(71,75,73,72,74),   // ف1=73، نصف=73، ف2=73  → سنوي=73
      },
      "stu3": { // سنوي: رياضيات=95، علوم=92، عربية=85، إنجليزية=74، إسلامية=90
        "sub1": g(94,96,95,93,97),
        "sub2": g(90,94,92,91,93),
        "sub3": g(83,87,85,84,86),
        "sub4": g(72,76,74,73,75),
        "sub5": g(88,92,90,89,91),
      },
      "stu4": { // سنوي: كل المواد راسب تقريباً
        "sub1": g(36,40,38,37,39),   // ف1=38، نصف=38، ف2=38  → سنوي=38
        "sub2": g(41,45,43,42,44),
        "sub3": g(31,35,33,32,34),
        "sub4": g(49,53,51,50,52),   // ف1=51، نصف=51، ف2=51  → سنوي=51 (ناجح)
        "sub5": g(38,42,40,39,41),
      },
    }};
    DB.lsSet(LS_KEYS.GRADES, gradesData);

    // حضور تجريبي (آخر 5 أيام)
    const attData = { [yr]: {} };
    const today = new Date();
    for (let i = 4; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];
      attData[yr][ds] = {
        "sec1": {
          "stu1": i===2 ? "absent" : "present",
          "stu2": "present",
          "stu3": i===4 ? "excused" : "present",
        },
        "sec2": {
          "stu4": "present",
          "stu5": i===1 ? "absent" : "present",
        }
      };
    }
    DB.lsSet(LS_KEYS.ATTENDANCE, attData);

    // إشعار تجريبي
    const notifs = { "demo-parent": {
      "n1": { message:"تم رصد درجات الشهر الأول لابنك علي", date: new Date().toISOString(), read:false },
      "n2": { message:"غاب ابنك علي يوم " + new Date(today.setDate(today.getDate()-2)).toLocaleDateString("ar-IQ"), date: new Date().toISOString(), read:false },
    }};
    DB.lsSet(LS_KEYS.NOTIFS, notifs);

    // إعدادات
    DB.lsSet(LS_KEYS.SETTINGS, { schoolName:"متوسطة الرشيد", currentYear: getCurrentYear(), logo:"🏫" });
  }

  /* ====================================================
     إنشاء حساب مستخدم جديد (مدير فقط)
     ==================================================== */
  async function createUser(email, password, profile) {
    // تشفير كلمة المرور قبل الحفظ
    const hashedPass = await DB.hashPass(password);
    const localUid = genId("usr");
    await DB.saveUser(localUid, { ...profile, email, _pass: hashedPass });
    if (!DB.isOnline()) return { ok: true, uid: localUid };
    // محاولة Firebase إن كان متصلاً
    try {
      const { createUserWithEmailAndPassword, getAuth, initializeApp } = window._firebaseModules;
      const secondaryApp = initializeApp(FIREBASE_CONFIG, `secondary_${Date.now()}`);
      const secAuth = getAuth(secondaryApp);
      const cred = await createUserWithEmailAndPassword(secAuth, email, password);
      const fbUid = cred.user.uid;
      await secAuth.signOut();
      // انقل الملف الشخصي إلى uid الحقيقي
      await DB.deleteUser(localUid);
      await DB.saveUser(fbUid, { email, ...profile, _pass: password });
      return { ok: true, uid: fbUid };
    } catch(e) {
      // Firebase فشل لكن الحساب المحلي موجود
      return { ok: true, uid: localUid };
    }
  }

  /* ====================================================
     الصلاحيات
     ==================================================== */
  function currentUser() { return _currentUser; }
  function isAdmin()   { return _currentUser?.role === ROLES.ADMIN; }
  function isTeacher() { return _currentUser?.role === ROLES.TEACHER; }
  function isParent()  { return _currentUser?.role === ROLES.PARENT; }
  function requireRole(role) {
    if (_currentUser?.role !== role) throw new Error("غير مصرح لك");
  }

  /* ====================================================
     ترجمة أخطاء Firebase
     ==================================================== */
  function _mapFirebaseError(code) {
    const map = {
      "auth/user-not-found":       "البريد الإلكتروني غير مسجل",
      "auth/wrong-password":       "كلمة المرور غير صحيحة",
      "auth/invalid-email":        "بريد إلكتروني غير صالح",
      "auth/user-disabled":        "الحساب موقوف",
      "auth/too-many-requests":    "محاولات كثيرة، حاول لاحقاً",
      "auth/email-already-in-use": "البريد الإلكتروني مستخدم مسبقاً",
      "auth/weak-password":        "كلمة المرور ضعيفة (6 أحرف على الأقل)",
      "auth/network-request-failed":"فشل الاتصال بالشبكة",
      "auth/invalid-credential":   "البيانات غير صحيحة",
    };
    return map[code] || "حدث خطأ، حاول مجدداً";
  }

  return { init, login, logout, createUser, currentUser, isAdmin, isTeacher, isParent };
})();
