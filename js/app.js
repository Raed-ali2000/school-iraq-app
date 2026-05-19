/* ===================================================
   app.js - التهيئة الرئيسية وإدارة التنقل
   =================================================== */

const App = (() => {

  let _currentPage  = "";
  let _navHistory   = [];
  let _skipHistory  = false;
  let _backOverride = null;

  /* ====================================================
     تعريف صفحات كل دور
     ==================================================== */
  const NAV_CONFIG = {
    [ROLES.ADMIN]: {
      bottom: [
        { id: "dashboard", icon: "🏠", label: "الرئيسية" },
        { id: "students",  icon: "👨‍🎓", label: "الطلاب" },
        { id: "grades",    icon: "📝", label: "الدرجات" },
        { id: "attendance",icon: "📅", label: "الحضور" },
        { id: "reports",   icon: "📊", label: "التقارير" },
      ],
      sidebar: [
        { section: "الإدارة" },
        { id: "dashboard",  icon: "🏠", label: "الرئيسية" },
        { id: "students",   icon: "👨‍🎓", label: "الطلاب" },
        { id: "grades",     icon: "📝", label: "الدرجات" },
        { id: "attendance", icon: "📅", label: "الحضور والغياب" },
        { section: "الإعداد" },
        { id: "sections-view", icon: "🏫", label: "الشعب" },
        { id: "teachers",    icon: "👨‍🏫", label: "المدرسون" },
        { id: "subjects",    icon: "📚", label: "المواد" },
        { id: "parents",     icon: "👨‍👩‍👦", label: "أولياء الأمور" },
        { id: "schedule",    icon: "🗓", label: "جدول الحصص" },
        { id: "teacher-att", icon: "🕐", label: "دوام المدرسين" },
        { id: "year",        icon: "📅", label: "السنة الدراسية" },
        { id: "midterm-entry", icon: "📊", label: "درجات نصف السنة" },
        { id: "eoy-entry",     icon: "🎓", label: "درجات آخر السنة" },
        { id: "exemptions",  icon: "📋", label: "الإعفاءات" },
        { id: "violations",  icon: "⚠",  label: "المخالفات والسلوك" },
        { id: "exam-schedule",icon: "📋", label: "جدول الامتحانات" },
        { section: "التقارير" },
        { id: "reports",            icon: "📊", label: "التقارير والطباعة" },
        { id: "section-results",    icon: "📋", label: "نتائج الشعبة" },
        { id: "monthly-report",     icon: "📊", label: "تقرير الشعبة الشهري" },
        { id: "stats",              icon: "📈", label: "الإحصائيات" },
        { id: "graduates",          icon: "🎓", label: "الخريجون" },
        { section: "النظام" },
        { id: "letters",            icon: "📜", label: "الكتب الرسمية" },
        { id: "network-share",      icon: "🌐", label: "مشاركة الوصول" },
        { id: "advanced-settings",  icon: "⚙️", label: "الإعدادات المتقدمة" },
      ]
    },
    [ROLES.SUPERVISOR]: {
      bottom: [
        { id: "dashboard",  icon: "🏠", label: "الرئيسية" },
        { id: "students",   icon: "👨‍🎓", label: "الطلاب" },
        { id: "grades",     icon: "📝", label: "الدرجات" },
        { id: "stats",      icon: "📈", label: "الإحصائيات" },
      ],
      sidebar: [
        { section: "ناظر / وكيل مدير" },
        { id: "dashboard",   icon: "🏠", label: "الرئيسية" },
        { id: "students",    icon: "👨‍🎓", label: "الطلاب" },
        { id: "grades",      icon: "📝", label: "الدرجات" },
        { id: "attendance",  icon: "📅", label: "الحضور" },
        { id: "sections-view", icon: "🏫", label: "الشعب" },
        { id: "teachers",    icon: "👨‍🏫", label: "المدرسون" },
        { id: "subjects",    icon: "📚", label: "المواد" },
        { id: "schedule",    icon: "🗓", label: "جدول الحصص" },
        { id: "teacher-att",  icon: "🕐", label: "دوام المدرسين" },
        { id: "violations",   icon: "⚠",  label: "المخالفات والسلوك" },
        { id: "exam-schedule",icon: "📋", label: "جدول الامتحانات" },
        { section: "التقارير" },
        { id: "reports",          icon: "📊", label: "التقارير" },
        { id: "section-results",  icon: "📋", label: "نتائج الشعبة" },
        { id: "monthly-report",   icon: "📊", label: "تقرير الشعبة الشهري" },
        { id: "stats",            icon: "📈", label: "الإحصائيات" },
        { id: "graduates",        icon: "🎓", label: "الخريجون" },
      ]
    },
    [ROLES.TEACHER]: {
      bottom: [
        { id: "t-dashboard",  icon: "🏠", label: "الرئيسية" },
        { id: "t-grades",     icon: "📝", label: "الدرجات" },
        { id: "t-attendance", icon: "📅", label: "الحضور" },
        { id: "t-students",   icon: "👨‍🎓", label: "طلابي" },
        { id: "t-schedule",   icon: "🗓", label: "جدولي" },
        { id: "exam-schedule", icon: "📋", label: "الامتحانات" },
      ],
      sidebar: [
        { section: "المدرس" },
        { id: "t-dashboard",    icon: "🏠", label: "الرئيسية" },
        { id: "t-grades",       icon: "📝", label: "درجاتي" },
        { id: "t-attendance",   icon: "📅", label: "الحضور" },
        { id: "t-students",     icon: "👨‍🎓", label: "طلابي" },
        { id: "t-schedule",     icon: "🗓", label: "جدولي الأسبوعي" },
        { id: "exam-schedule",  icon: "📋", label: "جدول الامتحانات" },
      ]
    },
    [ROLES.PARENT]: {
      bottom: [
        { id: "p-dashboard",  icon: "🏠", label: "الرئيسية" },
        { id: "p-grades",     icon: "📝", label: "الدرجات" },
        { id: "p-attendance", icon: "📅", label: "الحضور" },
        { id: "notifications",icon: "🔔", label: "الإشعارات" },
      ],
      sidebar: [
        { section: "ولي الأمر" },
        { id: "p-dashboard",  icon: "🏠", label: "الرئيسية" },
        { id: "p-grades",     icon: "📝", label: "الدرجات" },
        { id: "p-attendance", icon: "📅", label: "الحضور" },
        { id: "notifications",icon: "🔔", label: "الإشعارات" },
      ]
    }
  };

  /* ====================================================
     PAGE RENDERERS
     ==================================================== */
  const PAGE_RENDERERS = {
    // Admin
    "dashboard":  () => AdminUI.renderDashboard(),
    "students":   () => AdminUI.renderStudents(),
    "teachers":   () => AdminUI.renderTeachers(),
    "subjects":   () => AdminUI.renderSubjects(),
    "grades":     () => AdminUI.renderGrades(),
    "attendance": () => AdminUI.renderAttendance(),
    "reports":      () => AdminUI.renderReports(),
    "parents":      () => AdminUI.renderParents(),
    "year":         () => AdminUI.renderYearManagement(),
    "schedule":     () => AdminUI.renderSchedule(),
    "teacher-att":  () => AdminUI.renderTeacherAttendance(),
    "sections-view":      () => AdminUI.renderSectionsView(),
    "stats":              () => Reports.renderAdvancedStats(),
    "section-results":    () => Reports.renderSectionResults(),
    "graduates":          () => AdminUI.renderGraduates(),
    "exemptions":         () => AdminUI.renderExemptions(),
    "violations":         () => AdminUI.renderViolations(),
    "exam-schedule":      () => AdminUI.renderExamSchedule(),
    "monthly-report":     () => AdminUI.renderMonthlyReport(),
    "network-share":      () => AdminUI.renderNetworkShare(),
    "advanced-settings":  () => AdminUI.renderAdvancedSettings(),
    "letters":            () => AdminUI.renderOfficialLetters(),
    "student-profile":    () => AdminUI.renderStudentProfile(),
    "midterm-entry":      () => AdminUI.renderMidterm(),
    "eoy-entry":          () => AdminUI.renderEndOfYear(),
    // Teacher
    "t-dashboard":  () => TeacherUI.renderDashboard(),
    "t-grades":     () => TeacherUI.renderGrades(),
    "t-attendance": () => TeacherUI.renderAttendance(),
    "t-students":   () => TeacherUI.renderStudents(),
    "t-schedule":   () => TeacherUI.renderSchedule(),
    // Parent
    "p-dashboard":  () => ParentUI.renderDashboard(),
    "p-grades":     () => ParentUI.renderGrades(),
    "p-attendance": () => ParentUI.renderAttendance(),
    "notifications":() => ParentUI.renderNotifications(),
  };

  const PAGE_LABELS = {
    "dashboard": "الرئيسية", "students": "الطلاب", "teachers": "المدرسون",
    "subjects": "المواد", "grades": "الدرجات", "attendance": "الحضور والغياب",
    "reports": "التقارير", "parents": "أولياء الأمور", "year": "السنة الدراسية",
    "schedule": "جدول الحصص", "teacher-att": "دوام المدرسين",
    "sections-view": "الشعب", "stats": "الإحصائيات", "section-results": "نتائج الشعبة",
    "graduates": "الخريجون", "exemptions": "الإعفاءات", "advanced-settings": "الإعدادات المتقدمة", "letters": "الكتب الرسمية", "network-share": "مشاركة الوصول",
    "violations": "المخالفات والسلوك", "exam-schedule": "جدول الامتحانات", "monthly-report": "تقرير الشعبة الشهري",
    "student-profile": "ملف الطالب",
    "midterm-entry": "درجات نصف السنة",
    "eoy-entry":     "درجات آخر السنة",
    "t-dashboard": "الرئيسية", "t-grades": "الدرجات",
    "t-attendance": "الحضور", "t-students": "طلابي", "t-schedule": "جدولي الأسبوعي",
    "p-dashboard": "الرئيسية", "p-grades": "الدرجات",
    "p-attendance": "الحضور", "notifications": "الإشعارات",
  };

  /* ====================================================
     INIT
     ==================================================== */
  async function init() {
    showLoading("جاري تهيئة النظام...");

    // مهلة قصوى: إذا لم يُحَّمل النظام خلال 6 ثوانٍ → أظهر صفحة الدخول
    const _safetyTimer = setTimeout(() => {
      console.warn("App.init timeout — falling back to login");
      hideLoading();
      showLogin();
    }, 6000);

    try {
      // 0) تحقق من الإعداد الأول
      if (!localStorage.getItem("sms_setup_done")) {
        // إذا كان الخادم يعمل → الإعداد منجز في قاعدة البيانات، تخطَّ الويزارد
        const backendUp = await Promise.race([
          DB.checkBackend(true),   // force=true لتجاوز الـ cache
          new Promise(res => setTimeout(() => res(false), 5000))
        ]);
        if (backendUp) {
          localStorage.setItem("sms_setup_done", "1");
        } else {
          clearTimeout(_safetyTimer);
          hideLoading();
          Setup.show();
          return;
        }
      }

      // 1) تحقق فوري من جلسة محفوظة محلياً
      const saved = DB.lsGet(LS_KEYS.USER);
      if (saved && saved.uid && saved.role) {
        DB.initFirebase().catch(() => {});
        await _startApp(saved);
        clearTimeout(_safetyTimer);
        return;
      }

      // 2) لا جلسة → حاول Firebase بـ timeout قصير
      try {
        await Promise.race([
          DB.initFirebase(),
          new Promise((res) => setTimeout(res, 3000))
        ]);
      } catch(e) {}

      // 3) تحقق من Auth Firebase
      const user = await Auth.init().catch(() => null);
      clearTimeout(_safetyTimer);
      if (user) {
        await _startApp(user);
      } else {
        showLogin();
      }
    } catch(e) {
      console.error("App.init error:", e);
      clearTimeout(_safetyTimer);
      hideLoading();
      showLogin();
    }
  }

  async function _startApp(user) {
    try {
      _navHistory  = [];
      _skipHistory = false;
      _setupUI(user);
      const defaultPage = _getDefaultPage(user.role);
      navigate(defaultPage);
    } catch(e) {
      console.error("_startApp error:", e);
    } finally {
      hideLoading();
      showScreen("appScreen");
      updateNotifBadge();
      // فحص صحة التخزين بعد 4 ثوانٍ من التحميل
      setTimeout(() => checkStorageHealth(), 4000);
    }
  }

  function _isSupervisor() {
    const u = DB.lsGet(LS_KEYS.USER);
    return u?.role === ROLES.SUPERVISOR;
  }

  function _getDefaultPage(role) {
    if (role === ROLES.ADMIN)      return "dashboard";
    if (role === ROLES.SUPERVISOR) return "dashboard";
    if (role === ROLES.TEACHER)    return "t-dashboard";
    if (role === ROLES.PARENT)     return "p-dashboard";
    return "dashboard";
  }

  /* ====================================================
     UI SETUP
     ==================================================== */
  function _setupUI(user) {
    const settings = DB.getSettings();
    const initials = (user.name||"م").charAt(0);
    // Header
    _el("headerSchoolName").textContent = settings.schoolName || APP_NAME;
    _el("headerUserName").textContent   = user.name || user.email;
    _el("headerAvatar").textContent     = initials;
    // Sidebar
    _el("sidebarSchoolName") && (_el("sidebarSchoolName").textContent = settings.schoolName || APP_NAME);
    _el("sidebarUserName").textContent  = user.name || user.email;
    _el("sidebarUserRole").textContent  = ROLE_LABELS[user.role] || user.role;
    _el("sidebarAvatar").textContent    = initials;
    _el("sidebarYear").textContent      = `السنة الدراسية ${settings.currentYear || getCurrentYear()}`;

    const config = NAV_CONFIG[user.role] || NAV_CONFIG[ROLES.ADMIN];
    _buildSidebar(config.sidebar);
    _buildBottomNav(config.bottom);
  }

  function _buildSidebar(items) {
    const nav = _el("sidebarNav");
    if (!nav) return;
    nav.innerHTML = items.map(item => {
      if (item.section) return `<div class="nav-section-label">${item.section}</div>`;
      return `<div class="nav-item" id="snav-${item.id}" onclick="App.navigate('${item.id}');toggleSidebar()">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </div>`;
    }).join("");
  }

  function _buildBottomNav(items) {
    const nav = _el("bottomNav");
    if (!nav) return;
    nav.innerHTML = items.map(item => `
      <button class="bottom-nav-item" id="bnav-${item.id}" onclick="App.navigate('${item.id}')">
        <span class="bnav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </button>`).join("");
  }

  /* ====================================================
     NAVIGATION
     ==================================================== */
  function navigate(pageId) {
    const renderer = PAGE_RENDERERS[pageId];
    if (!renderer) return;

    if (!_skipHistory && _currentPage && _currentPage !== pageId) {
      _navHistory.push(_currentPage);
      if (_navHistory.length > 15) _navHistory.shift();
    }
    _backOverride = null;

    _currentPage = pageId;
    const content = _el("mainContent");
    if (content) content.innerHTML = renderer();

    // تهيئة الصفحات بعد تحميلها
    if (pageId === "exemptions")      AdminUI.filterExemptions();
    if (pageId === "violations")      AdminUI._loadVioTable();
    if (pageId === "exam-schedule")   AdminUI._loadExamTable();
    if (pageId === "t-dashboard")     TeacherUI.loadExamWidget();
    if (pageId === "student-profile") AdminUI._initStudentProfile();

    // Update header
    const _hpt = _el("headerPageTitle");
    if (_hpt) _hpt.textContent = PAGE_LABELS[pageId] || "";

    // Update active nav items
    document.querySelectorAll(".bottom-nav-item").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    const bnav = _el(`bnav-${pageId}`);
    const snav = _el(`snav-${pageId}`);
    if (bnav) bnav.classList.add("active");
    if (snav) snav.classList.add("active");

    // Post-render hooks
    setTimeout(() => {
      if (pageId === "reports")  AdminUI.initCharts();
      if (pageId === "stats")    Reports.initAdvancedCharts();
    }, 150);

    // Scroll to top
    window.scrollTo(0, 0);

    // تحديث زر الرجوع
    _updateFabBack();
  }

  function goBack() {
    if (_backOverride) {
      _backOverride();
      return;
    }
    if (!_navHistory.length) return;
    const prev = _navHistory.pop();
    _skipHistory = true;
    navigate(prev);
    _skipHistory = false;
    _updateFabBack();
  }

  function setBackOverride(fn) {
    _backOverride = fn;
    const btn = _el("fabBack");
    if (btn) btn.classList.remove("hidden");
  }

  function clearBackOverride() {
    _backOverride = null;
    _updateFabBack();
  }

  function _updateFabBack() {
    const btn = _el("fabBack");
    if (btn) btn.classList.toggle("hidden", !_backOverride && _navHistory.length === 0);
  }

  /* ====================================================
     AUTH EVENTS
     ==================================================== */
  function onUserReady(user) {
    _setupUI(user);
    updateNotifBadge();
  }

  /* ====================================================
     HEADER UPDATE
     ==================================================== */
  function updateHeaderInfo() {
    const settings = DB.getSettings();
    _el("headerSchoolName").textContent = settings.schoolName || APP_NAME;
    const yearEl = _el("sidebarYear");
    const nameEl = _el("sidebarSchoolName");
    if (yearEl) yearEl.textContent = `السنة الدراسية ${settings.currentYear || getCurrentYear()}`;
    if (nameEl) nameEl.textContent = settings.schoolName || APP_NAME;
    // Login page
    const ln = _el("loginSchoolName");
    const ll = _el("loginLogo");
    if (ln) ln.textContent = settings.schoolName || APP_NAME;
    if (ll) ll.textContent = settings.logo || "🏫";
  }

  /* ====================================================
     NOTIFICATIONS BADGE
     ==================================================== */
  function updateNotifBadge() {
    const user = Auth.currentUser();
    if (!user) return;
    const notifs = DB.getNotifs(user.uid);
    const unread = Object.values(notifs).filter(n => !n.read).length;
    const badge = document.querySelector(".notif-badge");
    if (!badge) return;
    if (unread > 0) {
      badge.textContent = unread > 99 ? "99+" : unread;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  /* ====================================================
     SCREENS
     ==================================================== */
  function showLoading(msg) {
    _el("loadingScreen")?.classList.remove("hidden");
    _el("loginScreen")?.classList.add("hidden");
    _el("appScreen")?.classList.add("hidden");
    if (msg) _el("loadingMsg").textContent = msg;
  }

  function hideLoading() {
    _el("loadingScreen")?.classList.add("hidden");
  }

  function showLogin() {
    hideLoading();
    const settings = DB.getSettings();
    const loginSchool = _el("loginSchoolName");
    const loginLogo   = _el("loginLogo");
    if (loginSchool) loginSchool.textContent = settings.schoolName || APP_NAME;
    if (loginLogo)   loginLogo.textContent   = settings.logo || "🏫";
    showScreen("loginScreen");
    // إخفاء الحسابات التجريبية بعد الإعداد
    const demoBlock = document.querySelector(".demo-accounts");
    if (demoBlock) {
      demoBlock.style.display = localStorage.getItem("sms_setup_done") ? "none" : "";
    }
    // عرض الحسابات المحفوظة
    setTimeout(() => _renderSavedAccounts(), 0);
    // offline check
    if (!navigator.onLine) {
      _el("offlineIndicator")?.classList.remove("hidden");
    }
  }

  function showScreen(id) {
    ["loadingScreen","loginScreen","appScreen","setupScreen"].forEach(s => {
      _el(s)?.classList.add("hidden");
    });
    _el(id)?.classList.remove("hidden");
  }

  function _el(id) { return document.getElementById(id); }

  // كشف _setupUI للاستخدام الخارجي
  function setupUI(user) { _setupUI(user); }

  return {
    init, navigate, goBack, setBackOverride, clearBackOverride,
    onUserReady, updateHeaderInfo, updateNotifBadge,
    showLoading, hideLoading, showLogin, showScreen, setupUI
  };
})();

/* ====================================================
   GLOBAL HELPERS - يُستخدم في onclick
   ==================================================== */

// Login form
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  App.init();

  // إغلاق نتائج بحث الصفحة الرئيسية عند الضغط خارجها
  document.addEventListener("click", (e) => {
    const wrap = document.querySelector(".dash-search-wrap");
    const res  = document.getElementById("dashSearchResults");
    if (res && wrap && !wrap.contains(e.target)) {
      res.classList.add("hidden");
    }
  });

  // زر الصعود للأعلى
  window.addEventListener("scroll", () => {
    const btn = document.getElementById("fabTop");
    if (btn) btn.classList.toggle("hidden", window.scrollY < 220);
  }, { passive: true });

  document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const btn      = document.getElementById("loginBtn");
    const errEl    = document.getElementById("loginError");

    btn.disabled = true;
    btn.innerHTML = `<div class="loading-spinner" style="width:20px;height:20px;border-width:2px"></div>`;
    errEl.classList.add("hidden");

    const result = await Auth.login(email, password);
    btn.disabled = false;
    btn.innerHTML = "<span>تسجيل الدخول</span>";

    if (result.ok) {
      _saveAccount(result.user, password);
      App.showLoading("جاري التحميل...");
      await DB.syncAll(result.user.uid, result.user.role);
      App.setupUI(result.user);
      App.showScreen("appScreen");
      App.navigate(_getDefaultPageByRole(result.user.role));
      App.hideLoading();
    } else {
      errEl.textContent = result.error;
      errEl.classList.remove("hidden");
    }
  });
});

function _getDefaultPageByRole(role) {
  if (role === ROLES.ADMIN)   return "dashboard";
  if (role === ROLES.TEACHER) return "t-dashboard";
  return "p-dashboard";
}

/* ============================================================
   SAVED ACCOUNTS - الحسابات المحفوظة
   ============================================================ */

const _ROLE_META = {
  admin:      { label: "مدير المدرسة",     color: "#2563eb", bg: "#eff6ff" },
  supervisor: { label: "ناظر / وكيل مدير", color: "#7c3aed", bg: "#f5f3ff" },
  teacher:    { label: "مدرس",             color: "#059669", bg: "#ecfdf5" },
  parent:     { label: "ولي أمر",          color: "#d97706", bg: "#fffbeb" },
};

/* ════════════════════════════════════════════════════════
   تشفير كلمات المرور المحفوظة — مقيّد بالجهاز
   المفتاح عشوائي ومخزون في localStorage ولا يُنقَل للخارج
   ════════════════════════════════════════════════════════ */
function _deviceKey() {
  const K = '_sms_dk';
  let key = localStorage.getItem(K);
  if (!key) {
    try {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      key = btoa(String.fromCharCode(...bytes));
    } catch {
      key = Math.random().toString(36).repeat(5).slice(0, 44);
    }
    localStorage.setItem(K, key);
  }
  return key;
}

function _encryptPass(pass) {
  if (!pass) return '';
  try {
    const key = _deviceKey();
    const enc = [...pass].map((c, i) =>
      c.charCodeAt(0) ^ key.charCodeAt(i % key.length)
    );
    return 'E2:' + btoa(enc.map(n => String.fromCharCode(n & 0xFF)).join(''));
  } catch { return ''; }
}

function _decryptPass(stored) {
  if (!stored || !stored.startsWith('E2:')) return '';
  try {
    const key = _deviceKey();
    const bytes = [...atob(stored.slice(3))].map(c => c.charCodeAt(0));
    return bytes.map((b, i) =>
      String.fromCharCode(b ^ key.charCodeAt(i % key.length))
    ).join('');
  } catch { return ''; }
}

function _getSavedAccounts() {
  try { return JSON.parse(localStorage.getItem(LS_KEYS.SAVED_ACCS) || "[]"); }
  catch { return []; }
}

function _saveAccount(user, password) {
  let accs = _getSavedAccounts().filter(a => a.email !== user.email);
  accs.unshift({
    email:     user.email,
    name:      user.name || user.email,
    role:      user.role,
    avatar:    (user.name || user.email).charAt(0),
    _p:        _encryptPass(password || ""), // مشفّر بمفتاح الجهاز
    lastLogin: new Date().toISOString()
  });
  if (accs.length > 5) accs = accs.slice(0, 5);
  localStorage.setItem(LS_KEYS.SAVED_ACCS, JSON.stringify(accs));
}

function removeSavedAccount(email) {
  const accs = _getSavedAccounts().filter(a => a.email !== email);
  localStorage.setItem(LS_KEYS.SAVED_ACCS, JSON.stringify(accs));
  _renderSavedAccounts();
}

async function selectSavedAccount(email) {
  const acc = _getSavedAccounts().find(a => a.email === email);
  const decrypted = acc ? _decryptPass(acc._p) : '';

  if (!acc || !decrypted) {
    // لا توجد كلمة مرور قابلة للفك — أملأ البريد فقط
    const emailEl = document.getElementById("loginEmail");
    if (emailEl) emailEl.value = email;
    const form = document.getElementById("loginForm");
    if (form) form.classList.remove("hidden");
    document.getElementById("loginPassword")?.focus();
    return;
  }

  App.showLoading("جاري تسجيل الدخول...");
  const result = await Auth.login(acc.email, decrypted);
  if (result.ok) {
    _saveAccount(result.user, acc._p);
    await DB.syncAll(result.user.uid, result.user.role);
    App.setupUI(result.user);
    App.showScreen("appScreen");
    App.navigate(_getDefaultPageByRole(result.user.role));
    App.hideLoading();
  } else {
    App.hideLoading();
    App.showLogin();
    // كلمة المرور تغيّرت — أحذف المحفوظة وأطلب إعادة الدخول
    removeSavedAccount(email);
    const emailEl = document.getElementById("loginEmail");
    if (emailEl) emailEl.value = email;
    const errEl = document.getElementById("loginError");
    if (errEl) {
      errEl.textContent = "تغيّرت كلمة المرور — أدخلها مجدداً";
      errEl.classList.remove("hidden");
    }
    const form = document.getElementById("loginForm");
    if (form) form.classList.remove("hidden");
    document.getElementById("loginPassword")?.focus();
  }
}

function toggleLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;
  const hidden = form.classList.toggle("hidden");
  if (!hidden) {
    document.getElementById("loginEmail")?.focus();
  }
}

function _renderSavedAccounts() {
  const section  = document.getElementById("savedAccountsSection");
  const listEl   = document.getElementById("savedAccountsList");
  if (!section || !listEl) return;

  const accs = _getSavedAccounts();
  if (!accs.length) {
    section.classList.add("hidden");
    const form = document.getElementById("loginForm");
    if (form) form.classList.remove("hidden");
    return;
  }

  section.classList.remove("hidden");

  listEl.innerHTML = accs.map(acc => {
    const meta = _ROLE_META[acc.role] || _ROLE_META.parent;
    return `
    <div class="saved-acc-card" onclick="selectSavedAccount('${acc.email}')">
      <div class="saved-acc-avatar" style="background:${meta.bg};color:${meta.color}">
        ${acc.avatar}
      </div>
      <div class="saved-acc-info">
        <div class="saved-acc-name">${acc.name}</div>
        <div class="saved-acc-meta">
          <span class="saved-acc-role" style="color:${meta.color}">${meta.label}</span>
          <span class="saved-acc-email">${acc.email}</span>
        </div>
      </div>
      <button type="button" class="saved-acc-remove"
        onclick="event.stopPropagation();removeSavedAccount('${acc.email}')"
        title="إزالة الحساب">✕</button>
    </div>`;
  }).join("");

  // إخفاء الفورم إن وُجدت حسابات محفوظة (يظهر بزر "حساب آخر")
  const form = document.getElementById("loginForm");
  if (form) form.classList.add("hidden");
}

/* ---- Sidebar Toggle ---- */
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  sidebar?.classList.toggle("open");
  overlay?.classList.toggle("active");
}

/* ============================================================
   معالج الإعداد الأول — First Run Wizard
   ============================================================ */
const Setup = (() => {

  const TOTAL = 4;
  let _step = 1;
  let _data = { logo: "🏫", schoolType: "متوسطة وإعدادية" };

  const GOVS = ["بغداد","البصرة","نينوى","أربيل","النجف","كربلاء","كركوك","الأنبار",
    "ديالى","واسط","صلاح الدين","ذي قار","القادسية","بابل","ميسان","المثنى","السليمانية","دهوك","حلبجة"];

  const LOGOS = ["🏫","🏛","📚","✏️","🎓","🔬","📐","🏆","⭐","🌟"];

  function show() {
    _step = 1; _data = { logo: "🏫", schoolType: "متوسطة وإعدادية" };
    _hideAllScreens();
    document.getElementById("setupScreen").classList.remove("hidden");
    _render();
  }

  function _hideAllScreens() {
    ["loadingScreen","loginScreen","appScreen","setupScreen"].forEach(id => {
      document.getElementById(id)?.classList.add("hidden");
    });
  }

  function _render() {
    // تحديث شريط التقدم
    const pct = _step === 1 ? 5 : Math.round((_step - 1) / (TOTAL - 1) * 100);
    document.getElementById("setupProgressFill").style.width = pct + "%";
    document.getElementById("setupStepBadge").textContent = `الخطوة ${_step} من ${TOTAL}`;

    // تحديث النقاط
    for (let i = 1; i <= TOTAL; i++) {
      const dot = document.getElementById(`swDot${i}`);
      if (!dot) continue;
      dot.className = "setup-dot" + (i < _step ? " done" : i === _step ? " active" : "");
    }

    document.getElementById("setupBody").innerHTML = _getStepHTML(_step);
    document.getElementById("setupNav").innerHTML  = _getNavHTML(_step);
  }

  function _getStepHTML(step) {
    if (step === 1) return `
      <div class="setup-step-icon">🏫</div>
      <div class="setup-step-title">مرحباً بك في نظام إدارة المدرسة</div>
      <div class="setup-step-sub">سنقوم معاً بإعداد النظام لمدرستك في 4 خطوات بسيطة.<br>يستغرق الإعداد أقل من دقيقتين.</div>
      <div style="background:var(--primary-light);border-radius:12px;padding:16px;font-size:13px;color:var(--primary)">
        <div style="font-weight:700;margin-bottom:8px">ما ستقوم بإعداده:</div>
        <div style="display:grid;gap:6px">
          <div>✅ معلومات المدرسة واسمها</div>
          <div>✅ حساب مدير المدرسة</div>
          <div>✅ السنة الدراسية الحالية</div>
        </div>
      </div>`;

    if (step === 2) return `
      <div class="setup-step-icon">📋</div>
      <div class="setup-step-title">معلومات المدرسة</div>
      <div class="setup-step-sub">أدخل البيانات الأساسية لمدرستك</div>

      <div class="setup-field">
        <label>اسم المدرسة <span class="req">*</span></label>
        <input id="swName" class="setup-input" placeholder="مثال: متوسطة الإمام علي للبنين"
          value="${_data.schoolName||""}" oninput="Setup._save()">
        <div class="setup-error" id="errSwName">أدخل اسم المدرسة</div>
      </div>

      <div class="setup-field">
        <label>نوع المدرسة</label>
        <div class="setup-type-grid">
          ${[["متوسطة","🏫"],["إعدادية","🏛"],["متوسطة وإعدادية","📚"]].map(([t,ic])=>`
            <button class="setup-type-btn ${_data.schoolType===t?"selected":""}"
              onclick="Setup._pickType('${t}',this)">
              <span class="setup-type-icon">${ic}</span>${t}
            </button>`).join("")}
        </div>
      </div>

      <div class="setup-field-row">
        <div class="setup-field">
          <label>المحافظة</label>
          <select id="swGov" class="setup-input" onchange="Setup._save()">
            <option value="">اختر...</option>
            ${GOVS.map(g=>`<option value="${g}" ${_data.governorate===g?"selected":""}>${g}</option>`).join("")}
          </select>
        </div>
        <div class="setup-field">
          <label>شعار المدرسة</label>
          <div class="emoji-picker-grid">
            ${LOGOS.map(e=>`<button class="emoji-opt ${_data.logo===e?"selected":""}"
              onclick="Setup._pickLogo('${e}',this)">${e}</button>`).join("")}
          </div>
        </div>
      </div>`;

    if (step === 3) return `
      <div class="setup-step-icon">👨‍💼</div>
      <div class="setup-step-title">حساب مدير المدرسة</div>
      <div class="setup-step-sub">سيُستخدم هذا الحساب لتسجيل الدخول وإدارة النظام</div>

      <div class="setup-field">
        <label>الاسم الكامل <span class="req">*</span></label>
        <input id="swAdminName" class="setup-input" placeholder="مثال: أحمد محمد الحسيني"
          value="${_data.adminName||""}" oninput="Setup._save()">
        <div class="setup-error" id="errSwAdminName">أدخل اسم المدير</div>
      </div>

      <div class="setup-field">
        <label>البريد الإلكتروني <span class="req">*</span></label>
        <input id="swAdminEmail" class="setup-input" type="email"
          placeholder="admin@school.iq"
          value="${_data.adminEmail||""}" oninput="Setup._save()">
        <div class="setup-error" id="errSwAdminEmail">أدخل بريد إلكتروني صحيح</div>
      </div>

      <div class="setup-field">
        <label>كلمة المرور <span class="req">*</span></label>
        <div class="setup-pass-wrap">
          <input id="swAdminPass" class="setup-input" type="password"
            placeholder="6 أحرف على الأقل" oninput="Setup._save()">
          <button class="setup-eye" type="button"
            onclick="Setup._togglePass('swAdminPass',this)">👁</button>
        </div>
        <div class="setup-error" id="errSwAdminPass">كلمة المرور يجب أن تكون 6 أحرف على الأقل</div>
      </div>

      <div class="setup-field">
        <label>تأكيد كلمة المرور <span class="req">*</span></label>
        <div class="setup-pass-wrap">
          <input id="swAdminPass2" class="setup-input" type="password"
            placeholder="أعد إدخال كلمة المرور" oninput="Setup._save()">
          <button class="setup-eye" type="button"
            onclick="Setup._togglePass('swAdminPass2',this)">👁</button>
        </div>
        <div class="setup-error" id="errSwAdminPass2">كلمتا المرور غير متطابقتين</div>
      </div>`;

    if (step === 4) return `
      <div class="setup-step-icon">📅</div>
      <div class="setup-step-title">السنة الدراسية</div>
      <div class="setup-step-sub">حدد السنة الدراسية الحالية للمدرسة</div>

      <div class="setup-field" style="margin-bottom:24px">
        <label>السنة الدراسية الحالية <span class="req">*</span></label>
        <input id="swYear" class="setup-input" placeholder="مثال: 2024-2025"
          value="${_data.currentYear || getCurrentYear()}" oninput="Setup._save()">
        <div class="setup-error" id="errSwYear">أدخل السنة الدراسية</div>
      </div>

      <div class="setup-done-info">
        <div style="font-size:13px;font-weight:700;color:var(--gray-600);margin-bottom:10px">ملخص الإعداد:</div>
        <div class="setup-done-row">
          <span>اسم المدرسة</span>
          <span>${_data.schoolName||"—"}</span>
        </div>
        <div class="setup-done-row">
          <span>نوع المدرسة</span>
          <span>${_data.schoolType||"—"}</span>
        </div>
        <div class="setup-done-row">
          <span>المحافظة</span>
          <span>${_data.governorate||"—"}</span>
        </div>
        <div class="setup-done-row">
          <span>اسم المدير</span>
          <span>${_data.adminName||"—"}</span>
        </div>
        <div class="setup-done-row">
          <span>البريد الإلكتروني</span>
          <span style="direction:ltr">${_data.adminEmail||"—"}</span>
        </div>
      </div>`;
  }

  function _getNavHTML(step) {
    const back = step > 1
      ? `<button class="setup-btn-back" onclick="Setup.prev()">→ رجوع</button>`
      : "";
    const next = step < TOTAL
      ? `<button class="setup-btn-next" onclick="Setup.next()">${step === 1 ? "ابدأ الإعداد ←" : "التالي ←"}</button>`
      : `<button class="setup-btn-next" onclick="Setup.complete()" style="background:linear-gradient(135deg,var(--success),var(--success-hover))">✅ دخول النظام</button>`;
    return back + next;
  }

  function _pickType(type, btn) {
    _data.schoolType = type;
    document.querySelectorAll(".setup-type-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
  }

  function _pickLogo(emoji, btn) {
    _data.logo = emoji;
    document.querySelectorAll(".emoji-opt").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
  }

  function _togglePass(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    inp.type = inp.type === "password" ? "text" : "password";
    btn.textContent = inp.type === "password" ? "👁" : "🙈";
  }

  function _save() {
    if (document.getElementById("swName"))       _data.schoolName  = document.getElementById("swName").value.trim();
    if (document.getElementById("swGov"))        _data.governorate = document.getElementById("swGov").value;
    if (document.getElementById("swAdminName"))  _data.adminName   = document.getElementById("swAdminName").value.trim();
    if (document.getElementById("swAdminEmail")) _data.adminEmail  = document.getElementById("swAdminEmail").value.trim();
    if (document.getElementById("swYear"))       _data.currentYear = document.getElementById("swYear").value.trim();
  }

  function _showErr(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg; el.classList.add("show");
    const inp = el.previousElementSibling?.tagName === "INPUT"
      ? el.previousElementSibling
      : el.closest(".setup-pass-wrap")?.querySelector("input");
    inp?.classList.add("error");
    setTimeout(() => { el.classList.remove("show"); inp?.classList.remove("error"); }, 3000);
  }

  function _validateStep(step) {
    _save();
    if (step === 2) {
      if (!_data.schoolName) { _showErr("errSwName", "أدخل اسم المدرسة"); return false; }
      return true;
    }
    if (step === 3) {
      if (!_data.adminName)  { _showErr("errSwAdminName", "أدخل اسم المدير"); return false; }
      const email = _data.adminEmail;
      if (!email || !/\S+@\S+\.\S+/.test(email)) { _showErr("errSwAdminEmail", "بريد إلكتروني غير صحيح"); return false; }
      const pass = document.getElementById("swAdminPass")?.value || "";
      if (pass.length < 6) { _showErr("errSwAdminPass", "كلمة المرور يجب أن تكون 6 أحرف على الأقل"); return false; }
      const pass2 = document.getElementById("swAdminPass2")?.value || "";
      if (pass !== pass2) { _showErr("errSwAdminPass2", "كلمتا المرور غير متطابقتين"); return false; }
      _data.adminPass = pass;
      return true;
    }
    if (step === 4) {
      if (!_data.currentYear) { _showErr("errSwYear", "أدخل السنة الدراسية"); return false; }
      return true;
    }
    return true;
  }

  function next() {
    if (!_validateStep(_step)) return;
    if (_step === 3) {
      // تحديث ملخص الخطوة 4
      _save();
    }
    _step++;
    _render();
  }

  function prev() {
    if (_step > 1) { _step--; _render(); }
  }

  async function complete() {
    _save();
    if (!_data.currentYear) { _showErr("errSwYear", "أدخل السنة الدراسية"); return; }

    // تجميد زر الإكمال
    const btn = document.querySelector("#setupNav button:last-child");
    if (btn) { btn.disabled = true; btn.textContent = "جاري التسجيل..."; }

    // محاولة التسجيل على السيرفر السحابي
    let cloudOk = false;
    try {
      const CLOUD = 'https://earnest-endurance-production-529e.up.railway.app/api';
      const resp = await fetch(CLOUD + '/auth/register-school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schoolName:    _data.schoolName,
          city:          _data.governorate || '',
          type:          _data.schoolType  || 'متوسطة',
          principalName: _data.adminName   || '',
          adminEmail:    _data.adminEmail,
          adminPassword: _data.adminPass,
          currentYear:   _data.currentYear,
        })
      });
      const result = await resp.json().catch(() => ({}));
      if (resp.ok && result.token) {
        localStorage.setItem('sms_jwt', result.token);
        if (result.refresh) localStorage.setItem('sms_jwt_refresh', result.refresh);
        cloudOk = true;
      } else if (result.error) {
        if (btn) { btn.disabled = false; btn.textContent = "إنهاء الإعداد"; }
        if (window.showToast) showToast(result.error, "error");
        return;
      }
    } catch(e) {
      // السيرفر غير متاح — نكمل محلياً
    }

    // حفظ إعدادات المدرسة محلياً
    DB.saveSettings({
      schoolName:     _data.schoolName,
      schoolType:     _data.schoolType || "متوسطة وإعدادية",
      governorate:    _data.governorate || "",
      logo:           _data.logo || "🏫",
      currentYear:    _data.currentYear,
      principalName:  _data.adminName,
    });

    if (!cloudOk) {
      // إنشاء حساب المدير محلياً فقط إذا فشل السيرفر
      const adminId = genId("usr");
      DB.saveUser(adminId, {
        name:  _data.adminName,
        email: _data.adminEmail,
        _pass: _data.adminPass,
        role:  ROLES.ADMIN,
        phone: "",
      });
    }

    // علامة الإعداد المكتمل
    localStorage.setItem("sms_setup_done", "1");

    // الانتقال لصفحة الدخول مع ملء البيانات مسبقاً
    _hideAllScreens();
    document.getElementById("loginScreen").classList.remove("hidden");
    const settings = DB.getSettings();
    const ln = document.getElementById("loginSchoolName");
    const ll = document.getElementById("loginLogo");
    if (ln) ln.textContent = settings.schoolName;
    if (ll) ll.textContent = settings.logo;
    document.getElementById("loginEmail").value    = _data.adminEmail;
    document.getElementById("loginPassword").value = _data.adminPass;

    const msg = cloudOk
      ? "تم تسجيل مدرستك على السيرفر السحابي! يمكنك الدخول الآن"
      : "تم إعداد النظام محلياً! يمكنك تسجيل الدخول الآن";
    if (window.showToast) showToast(msg, "success");
  }

  return { show, next, prev, complete, _save, _pickType, _pickLogo, _togglePass };
})();

/* ---- Quick Login (Demo) ---- */
function quickLogin(email, pass) {
  document.getElementById("loginEmail").value    = email;
  document.getElementById("loginPassword").value = pass;
  document.getElementById("loginForm").dispatchEvent(new Event("submit"));
}

/* ---- Password Toggle ---- */
const _EYE_OPEN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const _EYE_OFF  = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

function togglePassword(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  inp.type = inp.type === "password" ? "text" : "password";
  btn.innerHTML = inp.type === "password" ? _EYE_OPEN : _EYE_OFF;
}

/* ---- Notifications ---- */
function openNotifications() {
  const user = Auth.currentUser();
  if (!user) return;
  if (user.role === ROLES.PARENT) {
    App.navigate("notifications");
  } else {
    // عرض إشعارات المدير/المدرس في modal
    const notifs = DB.getNotifs(user.uid);
    const items = Object.entries(notifs).sort(([,a],[,b]) => new Date(b.date)-new Date(a.date));
    openModal("🔔 الإشعارات", items.length ?
      items.map(([id,n]) => `
        <div class="notif-item ${n.read?'':'unread'}" onclick="DB.markNotifRead('${user.uid}','${id}');this.classList.remove('unread')">
          <div class="notif-msg">${n.message}</div>
          <div class="notif-date">${formatDate(n.date?.split("T")[0])}</div>
        </div>`).join("") :
      `<div class="empty-state"><div class="empty-icon">🔔</div><p>لا إشعارات</p></div>`,
      [{ label: "إغلاق", cls: "btn-secondary", action: "closeModalForce()" }]
    );
  }
}

/* ---- Logout ---- */
async function logout() {
  if (confirm("هل تريد تسجيل الخروج؟")) {
    await Auth.logout();
    App.showLogin();
  }
}

/* ====================================================
   MODAL SYSTEM
   ==================================================== */
function openModal(title, body, buttons = [], size = "") {
  const overlay = document.getElementById("modalOverlay");
  const box     = document.getElementById("modalBox");
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML    = body;
  document.getElementById("modalFooter").innerHTML  = buttons.map(b =>
    `<button class="${b.cls}" onclick="${b.action}">${b.label}</button>`).join("");
  box.className = `modal-box${size ? " " + size : ""}`;
  overlay.classList.remove("hidden");
}

function closeModal(e) {
  if (e.target === document.getElementById("modalOverlay")) closeModalForce();
}

function closeModalForce() {
  document.getElementById("modalOverlay")?.classList.add("hidden");
}

/* ====================================================
   CONFIRM DIALOG
   ==================================================== */
function confirmAction(msg, onConfirm) {
  document.getElementById("confirmMsg").textContent = msg;
  document.getElementById("confirmOverlay").classList.remove("hidden");
  const yesBtn = document.getElementById("confirmYes");
  const newBtn = yesBtn.cloneNode(true);
  yesBtn.parentNode.replaceChild(newBtn, yesBtn);
  newBtn.onclick = () => { closeConfirm(); onConfirm(); };
}

function closeConfirm() {
  document.getElementById("confirmOverlay")?.classList.add("hidden");
}

/* ====================================================
   TOAST SYSTEM
   ==================================================== */
function showToast(msg, type = "info", duration = 3000) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  toast.innerHTML = `<span>${icons[type]||""}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(-20px)";
    toast.style.transition = "all 0.3s";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ====================================================
   DARK MODE
   ==================================================== */
function initTheme() {
  const saved = localStorage.getItem("sms_theme") || "light";
  applyTheme(saved, false);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next    = current === "dark" ? "light" : "dark";
  applyTheme(next, true);
}

function applyTheme(theme, save = true) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("themeToggleBtn");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
  if (save) localStorage.setItem("sms_theme", theme);
}

