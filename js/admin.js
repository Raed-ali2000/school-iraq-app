/* ===================================================
   admin.js - واجهة مدير المدرسة الكاملة
   =================================================== */

const AdminUI = (() => {

  /* ====================================================
     DASHBOARD - لوحة التحكم
     ==================================================== */
  function renderDashboard() {
    const settings = DB.getSettings();
    const year     = getCurrentYear();
    const user     = Auth.currentUser();
    const isSuper  = user?.role === ROLES.SUPERVISOR;
    const classes  = DB.getClasses();

    const SECTIONS = [
      {
        title: "الإدارة",
        color: "#2563eb",
        bg:    "#eff6ff",
        border:"#bfdbfe",
        items: [
          { id:"students",      icon:"👨‍🎓", label:"الطلاب",              desc:"إدارة بيانات الطلاب" },
          { id:"grades",        icon:"📝", label:"الدرجات",              desc:"رصد ومتابعة الدرجات" },
          { id:"attendance",    icon:"📅", label:"الحضور والغياب",       desc:"كشف الحضور اليومي" },
          { id:"sections-view", icon:"🏫", label:"الشعب",                desc:"إدارة الصفوف والشعب" },
          { id:"violations",    icon:"⚠",  label:"المخالفات والسلوك",   desc:"سجل السلوك والمخالفات" },
          ...(!isSuper ? [{ id:"exemptions", icon:"📋", label:"الإعفاءات", desc:"طلاب المعفون من الامتحانات" }] : []),
        ]
      },
      {
        title: "الكادر التعليمي",
        color: "#059669",
        bg:    "#ecfdf5",
        border:"#a7f3d0",
        items: [
          { id:"teachers",     icon:"👨‍🏫", label:"المدرسون",          desc:"بيانات هيئة التدريس" },
          { id:"subjects",     icon:"📚", label:"المواد",             desc:"المواد الدراسية" },
          ...(!isSuper ? [{ id:"parents", icon:"👨‍👩‍👦", label:"أولياء الأمور", desc:"تواصل مع الأهل" }] : []),
          { id:"schedule",      icon:"🗓", label:"جدول الحصص",        desc:"الجدول الأسبوعي" },
          { id:"exam-schedule", icon:"📋", label:"جدول الامتحانات",   desc:"مواعيد الامتحانات الفصلية" },
          { id:"teacher-att",   icon:"🕐", label:"دوام المدرسين",     desc:"حضور الكادر التعليمي" },
          ...(!isSuper ? [{ id:"year", icon:"📅", label:"السنة الدراسية", desc:"إدارة العام الدراسي" }] : []),
        ]
      },
      {
        title: "التقارير والوثائق",
        color: "#7c3aed",
        bg:    "#f5f3ff",
        border:"#ddd6fe",
        items: [
          { id:"reports",         icon:"📊", label:"التقارير والطباعة",    desc:"تصدير وطباعة التقارير" },
          { id:"section-results", icon:"📋", label:"نتائج الشعبة",        desc:"نتائج كل شعبة" },
          { id:"monthly-report",  icon:"📊", label:"تقرير الشعبة الشهري", desc:"التقرير الشهري للشعبة" },
          { id:"stats",           icon:"📈", label:"الإحصائيات",          desc:"رسوم بيانية وتحليلات" },
          { id:"graduates",       icon:"🎓", label:"الخريجون",            desc:"أرشيف الطلاب الخريجين" },
          ...(!isSuper ? [{ id:"letters", icon:"📜", label:"الكتب الرسمية", desc:"إصدار الكتب والوثائق" }] : []),
        ]
      },
      ...(!isSuper ? [{
        title: "النظام",
        color: "#64748b",
        bg:    "#f8fafc",
        border:"#e2e8f0",
        items: [
          { id:"network-share",     icon:"🌐", label:"مشاركة الوصول",       desc:"رابط الدخول للمدرسين وأولياء الأمور" },
          { id:"advanced-settings", icon:"⚙️", label:"الإعدادات المتقدمة", desc:"Firebase والنسخ الاحتياطي" },
        ]
      }] : []),
    ];

    return `
    <div class="page active" id="page-dashboard">

      <!-- ترحيب -->
      <div class="dash-welcome">
        <div>
          <div class="dash-welcome-title">مرحباً بك 👋</div>
          <div class="dash-welcome-sub">${esc(settings.schoolName || APP_NAME)} — السنة الدراسية ${settings.currentYear || year}</div>
        </div>
        <button class="btn-secondary btn-sm" onclick="AdminUI.showSettingsModal()">⚙️ الإعدادات</button>
      </div>

      <!-- شريط البحث السريع -->
      <div class="dash-search-wrap">
        <div class="dash-search-row">
          <div class="dash-search-input-wrap">
            <span class="dash-search-icon">🔍</span>
            <input class="dash-search-input" id="dashSearch"
              placeholder="ابحث عن طالب بالاسم..."
              oninput="AdminUI.runDashSearch()"
              autocomplete="off">
            <button class="dash-mic-btn" id="dashMicBtn"
              onclick="AdminUI.startVoiceSearch()" title="بحث صوتي">🎤</button>
          </div>
          <select class="filter-select dash-filter" id="dashClassFilter"
            onchange="AdminUI.loadDashSections()">
            <option value="">كل الصفوف</option>
            ${Object.entries(classes).map(([cid,c]) =>
              `<option value="${cid}">${c.name}</option>`).join("")}
          </select>
          <select class="filter-select dash-filter" id="dashSectionFilter"
            onchange="AdminUI.runDashSearch()">
            <option value="">كل الشعب</option>
          </select>
        </div>
        <div id="dashSearchResults" class="dash-search-results hidden"></div>
      </div>

      <!-- قسم التنقل الرئيسي -->
      <div class="home-nav-wrap">
        ${SECTIONS.map(sec => `
        <div class="home-section" style="--hs-color:${sec.color};--hs-bg:${sec.bg};--hs-border:${sec.border}">
          <div class="home-section-header">
            <span class="home-section-bar" style="background:${sec.color}"></span>
            <span class="home-section-title" style="color:${sec.color}">${sec.title}</span>
          </div>
          <div class="home-cards-grid">
            ${sec.items.map(item => `
            <button class="home-card"
              style="--hc-color:${sec.color};--hc-bg:${sec.bg};--hc-border:${sec.border}"
              onclick="App.navigate('${item.id}')">
              <span class="home-card-icon">${item.icon}</span>
              <span class="home-card-label">${item.label}</span>
              <span class="home-card-desc">${item.desc}</span>
            </button>`).join("")}
          </div>
        </div>`).join("")}
      </div>

    </div>`;
  }

  /* ====================================================
     STUDENTS PAGE
     ==================================================== */
  function renderStudents() {
    const classes  = DB.getClasses();
    const students = Object.entries(DB.getStudents());
    return `
    <div class="page active" id="page-students">
      <div class="page-header">
        <h2>👨‍🎓 الطلاب</h2>
        <div class="page-actions">
          <button class="btn-primary" onclick="AdminUI.showStudentModal()">+ إضافة طالب</button>
          <button class="btn-secondary" onclick="Reports.showImportModal()">📥 استيراد Excel</button>
          <button class="btn-secondary" onclick="Reports.exportStudentsExcel()">📊 تصدير Excel</button>
        </div>
      </div>
      <div class="search-bar">
        <div class="search-input-wrap" style="flex:2">
          <span class="search-icon">🔍</span>
          <input class="search-input" id="stuSearch"
            placeholder="ابحث بالاسم، رقم الطالب، ولي الأمر، رقم الهاتف..."
            oninput="AdminUI.filterStudents()">
        </div>
        <select class="filter-select" id="stuClassFilter" onchange="AdminUI.filterStudents()">
          <option value="">كل الصفوف</option>
          ${Object.entries(classes).map(([cid,c]) =>
            `<option value="${cid}">${c.name}</option>`).join("")}
        </select>
        <select class="filter-select" id="stuSectionFilter" onchange="AdminUI.filterStudents()">
          <option value="">كل الشعب</option>
        </select>
        <div class="search-count">
          <span id="stuCount" class="chip blue">${Object.keys(DB.getStudents()).length} طالب</span>
        </div>
      </div>
      <div class="card">
        <div class="table-wrapper">
          <table id="studentsTable">
            <thead>
              <tr>
                <th>#</th>
                <th>اسم الطالب</th>
                <th>الصف</th>
                <th>الشعبة</th>
                <th>الجنس</th>
                <th>تاريخ الميلاد</th>
                <th>ولي الأمر</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody id="studentsBody">
              ${_renderStudentsRows(students)}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }

  function _renderStudentsRows(students) {
    if (!students.length) return `<tr><td colspan="8"><div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لا يوجد طلاب</p></div></td></tr>`;
    return students.map(([id, s], i) => {
      const cls = DB.getClass(s.classId);
      const sec = cls ? DB.getSection(s.classId, s.sectionId) : null;
      const parent = DB.getUser(s.parentUID || "");
      return `<tr style="cursor:pointer" onclick="AdminUI.openStudentProfile('${id}')">
        <td>${i+1}</td>
        <td><strong>${esc(s.name)}</strong></td>
        <td>${cls ? esc(cls.name) : "-"}</td>
        <td>${sec ? esc(sec.name) : "-"}</td>
        <td>${s.gender || "-"}</td>
        <td>${formatDate(s.birthDate)}</td>
        <td>${parent ? esc(parent.name) : "-"}</td>
        <td>
          <div class="table-actions" onclick="event.stopPropagation()">
            <button class="btn-icon success" onclick="AdminUI.showStudentModal('${id}')" title="تعديل">✏️</button>
            <button class="btn-icon" onclick="AdminUI.viewStudentReport('${id}')" title="تقرير الطالب">📊</button>
            <button class="btn-icon" onclick="Reports.showAcademicHistory('${id}')" title="السجل الأكاديمي" style="background:var(--brand-50);color:var(--primary)">📚</button>
            <button class="btn-icon danger" onclick="AdminUI.deleteStudent('${id}')" title="حذف">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join("");
  }

  function filterStudents() {
    const q       = (document.getElementById("stuSearch")?.value || "").trim().toLowerCase();
    const classId = document.getElementById("stuClassFilter")?.value || "";
    const secId   = document.getElementById("stuSectionFilter")?.value || "";

    // تحديث فلتر الشعب
    const secSel = document.getElementById("stuSectionFilter");
    if (classId && secSel) {
      const secs = DB.getSections(classId);
      secSel.innerHTML = `<option value="">كل الشعب</option>` +
        Object.entries(secs).map(([sid,s]) =>
          `<option value="${sid}" ${sid===secId?"selected":""}>${esc(s.name)}</option>`).join("");
    } else if (!classId && secSel) {
      secSel.innerHTML = `<option value="">كل الشعب</option>`;
    }

    const users = DB.getUsers();
    let students = Object.entries(DB.getStudents());

    // بحث ذكي متعدد الحقول
    if (q) {
      students = students.filter(([id, s]) => {
        if (s.name.toLowerCase().includes(q)) return true;              // الاسم
        if (id.toLowerCase().includes(q)) return true;                  // رقم الطالب
        const parent = users[s.parentUID];
        if (parent) {
          if (parent.name.toLowerCase().includes(q)) return true;       // اسم ولي الأمر
          if (parent.phone && parent.phone.includes(q)) return true;    // هاتف ولي الأمر
        }
        const cls = DB.getClass(s.classId);
        if (cls && cls.name.toLowerCase().includes(q)) return true;     // اسم الصف
        return false;
      });
    }

    if (classId) students = students.filter(([,s]) => s.classId === classId);
    if (secId)   students = students.filter(([,s]) => s.sectionId === secId);

    const body = document.getElementById("studentsBody");
    if (body) body.innerHTML = _renderStudentsRows(students);

    // تحديث العداد
    const countEl = document.getElementById("stuCount");
    if (countEl) countEl.textContent = `${students.length} طالب`;
  }

  /* ====================================================
     TEACHERS PAGE
     ==================================================== */
  function renderTeachers() {
    const teachers = Object.entries(DB.getUsers()).filter(([,u]) => u.role === ROLES.TEACHER);
    const allSections = DB.getAllSections();

    return `
    <div class="page active" id="page-teachers">
      <div class="page-header">
        <h2>👨‍🏫 المدرسون</h2>
        <button class="btn-primary" onclick="AdminUI.showTeacherModal()">+ إضافة مدرس</button>
      </div>

      <!-- إحصائيات سريعة -->
      <div class="dash-stats-row" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--space-4)">
        <div class="dash-stat-box blue">
          <div class="dsb-icon">👨‍🏫</div>
          <div class="dsb-value">${teachers.length}</div>
          <div class="dsb-label">مجموع المدرسين</div>
        </div>
        <div class="dash-stat-box green">
          <div class="dsb-icon">📚</div>
          <div class="dsb-value">${Object.keys(DB.getSubjects()).length}</div>
          <div class="dsb-label">المواد الدراسية</div>
        </div>
        <div class="dash-stat-box purple">
          <div class="dsb-icon">🏫</div>
          <div class="dsb-value">${allSections.length}</div>
          <div class="dsb-label">الشعب المخصصة</div>
        </div>
      </div>

      ${teachers.length === 0 ? `
      <div class="card">
        <div class="empty-state" style="padding:48px">
          <div class="empty-icon">👨‍🏫</div>
          <p>لا يوجد مدرسون مضافون بعد</p>
          <small>اضغط "+ إضافة مدرس" لإضافة أول مدرس</small>
          <button class="btn-primary mt-12" onclick="AdminUI.showTeacherModal()">+ إضافة أول مدرس</button>
        </div>
      </div>` : `
      <div class="teachers-grid">
        ${teachers.map(([uid, u]) => {
          const secIds  = u.sectionIds || [];
          const mySecLabels = secIds.map(sid => {
            const sec = allSections.find(x => x.sectionId === sid);
            return sec ? `${sec.className} - ${sec.sectionName}` : null;
          }).filter(Boolean);
          const stuCount = secIds.reduce((n, sid) => n + DB.getStudentsBySection(sid).length, 0);
          const initials = u.name?.split(" ").map(w=>w[0]).slice(0,2).join("") || "م";
          const colors = ["blue","green","purple","orange","teal"];
          const color = colors[Math.abs(uid.charCodeAt(0) + uid.charCodeAt(1||0)) % colors.length];
          return `
          <div class="teacher-card">
            <div class="tc-header tc-${color}">
              <div class="tc-avatar">${initials}</div>
              <div class="tc-actions">
                <button class="tc-btn" onclick="AdminUI.showTeacherModal('${uid}')" title="تعديل">✏️</button>
                <button class="tc-btn" onclick="AdminUI.sendNotifModal('${uid}')" title="إشعار">🔔</button>
                <button class="tc-btn danger" onclick="AdminUI.deleteUserAccount('${uid}')" title="حذف">🗑️</button>
              </div>
            </div>
            <div class="tc-body">
              <div class="tc-name">${esc(u.name)}</div>
              <div class="tc-email">${esc(u.email)}</div>
              ${u.phone ? `<div class="tc-phone">📞 ${esc(u.phone)}</div>` : ""}

              <div class="tc-divider"></div>

              <div class="tc-info-row" style="align-items:flex-start">
                <span class="tc-info-label">المواد</span>
                <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end">
                  ${(() => {
                    const ids = u.subjectIds?.length ? u.subjectIds
                      : (u.subjectId ? [u.subjectId] : []);
                    return ids.length
                      ? ids.map(id => { const s = DB.getSubject(id); return s ? `<span class="chip blue sm">${esc(s.name)}</span>` : ""; }).join("")
                      : `<span class="text-muted text-xs">غير محدد</span>`;
                  })()}
                </div>
              </div>
              <div class="tc-info-row">
                <span class="tc-info-label">الطلاب</span>
                <span class="fw-700" style="color:var(--primary)">${stuCount} طالب</span>
              </div>
              <div class="tc-info-row" style="align-items:flex-start">
                <span class="tc-info-label">الشعب</span>
                <div class="tc-sections">
                  ${mySecLabels.length
                    ? mySecLabels.map(s=>`<span class="chip gray xs">${esc(s)}</span>`).join("")
                    : `<span class="text-muted text-xs">لم تُحدد شعب</span>`}
                </div>
              </div>
            </div>
            <div class="tc-footer">
              <button class="btn-ghost w-full" onclick="AdminUI.showTeacherModal('${uid}')">
                ✏️ تعديل البيانات
              </button>
            </div>
          </div>`;
        }).join("")}
      </div>`}
    </div>`;
  }

  function showTeacherModal(uid = null) {
    const u        = uid ? DB.getUser(uid) : null;
    const subjects = DB.getSubjects();
    const allSecs  = DB.getAllSections();

    openModal(uid ? "✏️ تعديل بيانات المدرس" : "➕ إضافة مدرس جديد", `
      <div class="form-row">
        <div class="form-group">
          <label>الاسم الكامل <span style="color:var(--danger)">*</span></label>
          <input type="text" id="tName" class="form-control"
            value="${esc(u?.name||"")}" placeholder="اسم المدرس الكامل">
          <span class="field-error hidden" id="errTName"></span>
        </div>
        <div class="form-group">
          <label>رقم الهاتف</label>
          <input type="tel" id="tPhone" class="form-control"
            value="${esc(u?.phone||"")}" placeholder="07xxxxxxxxx">
        </div>
      </div>

      <div class="form-group">
        <label>البريد الإلكتروني <span style="color:var(--danger)">*</span></label>
        <input type="email" id="tEmail" class="form-control"
          value="${esc(u?.email||"")}" placeholder="teacher@school.iq"
          ${uid ? "readonly style=\"background:var(--gray-50)\"" : ""}>
        <span class="field-error hidden" id="errTEmail"></span>
      </div>

      <div class="form-group">
        <label>المواد الدراسية
          <span class="text-muted text-xs">(يمكن اختيار أكثر من مادة)</span>
        </label>
        <div class="sections-check-grid" id="tSubjectsGrid">
          ${Object.keys(subjects).length === 0
            ? `<div class="text-muted text-sm" style="padding:8px">لا توجد مواد — أضف المواد أولاً</div>`
            : Object.entries(subjects).map(([id,s]) => {
                const checked = (u?.subjectIds||[]).includes(id)
                  || u?.subjectId === id; // backward compat
                return `<label class="sec-check-item">
                  <input type="checkbox" name="tSubjectCb" value="${id}" ${checked?"checked":""}>
                  <span>${esc(s.name)}</span>
                </label>`;
              }).join("")}
        </div>
      </div>

      ${!uid ? `
      <div class="form-row">
        <div class="form-group">
          <label>كلمة المرور <span style="color:var(--danger)">*</span></label>
          <div class="password-wrap">
            <input type="password" id="tPass" class="form-control" placeholder="6 أحرف على الأقل">
            <button type="button" class="eye-btn" onclick="togglePassword('tPass',this)">👁</button>
          </div>
          <span class="field-error hidden" id="errTPass"></span>
        </div>
        <div class="form-group">
          <label>تأكيد كلمة المرور</label>
          <div class="password-wrap">
            <input type="password" id="tPass2" class="form-control" placeholder="أعد الإدخال">
            <button type="button" class="eye-btn" onclick="togglePassword('tPass2',this)">👁</button>
          </div>
          <span class="field-error hidden" id="errTPass2"></span>
        </div>
      </div>` : `
      <div class="form-group">
        <label>تغيير كلمة المرور <span class="text-muted text-xs">(اتركه فارغاً إذا لا تريد التغيير)</span></label>
        <div class="password-wrap">
          <input type="password" id="tPass" class="form-control" placeholder="كلمة مرور جديدة...">
          <button type="button" class="eye-btn" onclick="togglePassword('tPass',this)">👁</button>
        </div>
      </div>`}

      <div class="form-group">
        <label>الشعب المخصصة للمدرس</label>
        <div class="sections-check-grid" id="tSectionsGrid">
          ${allSecs.length === 0
            ? `<div class="text-muted text-sm" style="padding:8px">لا توجد شعب — أضف صفوفاً وشعباً أولاً</div>`
            : allSecs.map(sec => `
              <label class="sec-check-item">
                <input type="checkbox" value="${sec.sectionId}"
                  ${(u?.sectionIds||[]).includes(sec.sectionId) ? "checked" : ""}>
                <span>${esc(sec.className)} - ${esc(sec.sectionName)}</span>
              </label>`).join("")}
        </div>
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveTeacher('${uid||""}')` },
      { label: "إلغاء",  cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  async function saveTeacher(uid) {
    _clearFieldErrors();
    const name  = document.getElementById("tName")?.value.trim();
    const email = document.getElementById("tEmail")?.value.trim();
    const phone = document.getElementById("tPhone")?.value.trim() || "";
    const pass  = document.getElementById("tPass")?.value || "";
    const pass2 = document.getElementById("tPass2")?.value || "";

    let ok = true;
    if (!name || name.length < 2) { _showFieldError("errTName","الاسم يجب أن يكون حرفين على الأقل"); ok=false; }
    if (!email || !_isValidEmail(email)) { _showFieldError("errTEmail","بريد إلكتروني غير صحيح"); ok=false; }
    if (!uid) {
      if (pass.length < 6) { _showFieldError("errTPass","كلمة المرور 6 أحرف على الأقل"); ok=false; }
      else if (pass !== pass2) { _showFieldError("errTPass2","كلمتا المرور غير متطابقتين"); ok=false; }
      if (Object.values(DB.getUsers()).find(u => u.email === email)) {
        _showFieldError("errTEmail","البريد مستخدم مسبقاً"); ok=false;
      }
    }
    if (!ok) return;

    const sectionIds = Array.from(
      document.querySelectorAll("#tSectionsGrid input[type=checkbox]:checked")
    ).map(c => c.value);

    const subjectIds = Array.from(
      document.querySelectorAll("#tSubjectsGrid input[type=checkbox]:checked")
    ).map(c => c.value);

    let targetUid = uid;
    if (!uid) {
      const res = await Auth.createUser(email, pass, { name, role: ROLES.TEACHER, phone });
      if (!res.ok) return showToast(res.error, "error");
      targetUid = res.uid;
    }

    const profile = { name, email, role: ROLES.TEACHER, phone, subjectIds, sectionIds };
    if (uid && pass.length >= 6) profile._pass = pass;
    await DB.saveUser(targetUid, profile);

    closeModalForce();
    showToast(uid ? "تم تحديث بيانات المدرس" : "تم إضافة المدرس بنجاح", "success");
    App.navigate("teachers");
  }

  /* ====================================================
     SUBJECTS PAGE
     ==================================================== */
  function renderSubjects() {
    const subjects = Object.entries(DB.getSubjects());
    return `
    <div class="page active" id="page-subjects">
      <div class="page-header">
        <h2>📚 المواد الدراسية</h2>
        <button class="btn-primary" onclick="AdminUI.showSubjectModal()">+ إضافة مادة</button>
      </div>
      <div class="card">
        <div class="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>اسم المادة</th><th>المدرس</th><th>الإجراءات</th></tr></thead>
            <tbody>
              ${subjects.length ? subjects.map(([id, s], i) => {
                const teacher = DB.getUser(s.teacherId || "");
                return `<tr>
                  <td>${i+1}</td>
                  <td><strong>${esc(s.name)}</strong></td>
                  <td>${teacher ? esc(teacher.name) : "-"}</td>
                  <td>
                    <div class="table-actions">
                      <button class="btn-icon success" onclick="AdminUI.showSubjectModal('${id}')">✏️</button>
                      <button class="btn-icon danger" onclick="AdminUI.deleteSubject('${id}')">🗑️</button>
                    </div>
                  </td>
                </tr>`;
              }).join("") : `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon">📚</div><p>لا توجد مواد</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     GRADES PAGE (للمدير) — اختر شعبة ← قائمة طلاب ← درجات طالب
     ==================================================== */
  function renderGrades() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-grades">
      <div class="page-header">
        <h2>📝 الدرجات</h2>
        <div class="page-actions">
          <button class="btn-secondary" onclick="AdminUI.showGradeLocksModal()">🔓 إدارة القفل</button>
          <button class="btn-secondary" onclick="Reports.exportGradesExcel()">📊 تصدير Excel</button>
        </div>
      </div>
      <div class="search-bar">
        <select class="filter-select" id="gradeClassSel" onchange="AdminUI.loadGradeSection()">
          <option value="">اختر الصف...</option>
          ${Object.entries(classes).map(([cid,c]) => `<option value="${cid}">${c.name}</option>`).join("")}
        </select>
        <select class="filter-select" id="gradeSectionSel" onchange="AdminUI.loadStudentsList()">
          <option value="">اختر الشعبة...</option>
        </select>
      </div>
      <div id="gradeMainContainer">
        <div class="empty-state"><div class="empty-icon">📝</div><p>اختر الصف والشعبة لعرض الطلاب</p></div>
      </div>
    </div>`;
  }

  function loadGradeSection() {
    const classId = document.getElementById("gradeClassSel")?.value;
    const secSel  = document.getElementById("gradeSectionSel");
    if (!secSel) return;
    const secs = classId ? DB.getSections(classId) : {};
    secSel.innerHTML = `<option value="">اختر الشعبة...</option>` +
      Object.entries(secs).map(([sid,s]) => `<option value="${sid}">${esc(s.name)}</option>`).join("");
    document.getElementById("gradeMainContainer").innerHTML =
      `<div class="empty-state"><div class="empty-icon">📝</div><p>اختر الشعبة</p></div>`;
  }

  // قائمة الطلاب كبطاقات
  function loadStudentsList() {
    App.clearBackOverride();
    const sectionId = document.getElementById("gradeSectionSel")?.value;
    const container = document.getElementById("gradeMainContainer");
    if (!container) return;
    if (!sectionId) { container.innerHTML = `<div class="empty-state"><div class="empty-icon">📝</div><p>اختر الشعبة</p></div>`; return; }

    const year     = getCurrentYear();
    const students = DB.getStudentsBySection(sectionId);
    const subjects = DB.getSubjects();
    const subCount = Object.keys(subjects).length;

    if (!students.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لا يوجد طلاب في هذه الشعبة</p></div>`;
      return;
    }

    const cards = students.map((s, i) => {
      const grades   = DB.getGrades(year);
      const stuGrades = grades[s.id] || {};
      const totals    = Object.values(subjects).map((_, idx) => {
        const subId = Object.keys(subjects)[idx];
        return calcTotal(stuGrades[subId] || {});
      });
      const avg = totals.length ? Math.round(totals.reduce((a,b) => a+b, 0) / totals.length) : 0;
      const filledSubs = Object.keys(stuGrades).length;
      const pass = avg >= PASS_PERCENT;

      return `
      <div class="stu-grade-card" onclick="AdminUI.showStudentGrades('${s.id}','${sectionId}')">
        <div class="sgc-avatar">${esc(s.name.charAt(0))}</div>
        <div class="sgc-info">
          <div class="sgc-name">${i+1}. ${esc(s.name)}</div>
          <div class="sgc-meta">${filledSubs} من ${subCount} مادة مُدخلة</div>
        </div>
        <div class="sgc-avg ${filledSubs ? (pass?'sgc-pass':'sgc-fail') : ''}">
          ${filledSubs ? avg : '—'}
          <div class="sgc-avg-label">معدل</div>
        </div>
        <div class="sgc-arrow">◄</div>
      </div>`;
    }).join("");

    container.innerHTML = `
    <div class="card">
      <div class="card-header"><h3>${students.length} طالب · اضغط على الطالب لإدخال درجاته</h3></div>
      <div class="stu-grade-list">${cards}</div>
    </div>`;
  }

  // درجات طالب واحد — المواد أسفل بعض، الفترات أفقياً
  function showStudentGrades(studentId, sectionId) {
    const container = document.getElementById("gradeMainContainer");
    if (!container) return;

    // زر الرجوع العائم يعود لقائمة الطلاب وليس للصفحة الرئيسية
    App.setBackOverride(() => loadStudentsList());

    const year     = getCurrentYear();
    const student  = DB.getStudent(studentId);
    const subjects = DB.getSubjects();
    const allSecs  = DB.getAllSections();
    const secInfo  = allSecs.find(x => x.sectionId === sectionId);

    if (!student) return;

    const inp = (subId, key, val) => {
      const cls = val !== "" ? (Number(val) >= 50 ? "pass" : "fail") : "";
      return `<input class="grade-input grade-matrix-inp ${cls}" type="number" min="0" max="100"
        value="${val}" data-key="${key}" data-sub="${subId}" data-max="100"
        lang="en" inputmode="numeric"
        oninput="AdminUI.onGradeInput(this)"
        onchange="AdminUI.updateRowGrades(this.closest('tr'))">`;
    };

    const calcCell = (val, show, spanCls) =>
      `<td class="calc-cell text-center">
        <span class="calc-badge ${show?(val>=50?'calc-pass':'calc-fail'):'calc-empty'} ${spanCls}">${show?val:'—'}</span>
      </td>`;

    const rows = Object.entries(subjects).map(([subId, sub]) => {
      const g   = DB.getStudentSubjectGrade(year, studentId, subId);
      const bd  = calcGradeBreakdown(g);
      const hasM1M2 = g.monthly1 !== undefined || g.monthly2 !== undefined;
      const hasMid  = g.midterm  !== undefined;
      const hasM3M4 = g.monthly3 !== undefined || g.monthly4 !== undefined;
      const hasAny  = hasM1M2 || hasMid || hasM3M4;
      const pass    = bd.hasEY && hasAny && isPass(bd.finalResult);

      return `<tr data-sub="${subId}">
        <td class="sub-name-cell"><strong>${esc(sub.name)}</strong></td>
        <td class="grade-cell-td">${inp(subId,'monthly1', g.monthly1??'')}</td>
        <td class="grade-cell-td">${inp(subId,'monthly2', g.monthly2??'')}</td>
        ${calcCell(bd.term1, hasM1M2, 'term1-cell')}
        <td class="grade-cell-td mid-cell">${inp(subId,'midterm', g.midterm??'')}</td>
        <td class="grade-cell-td">${inp(subId,'monthly3', g.monthly3??'')}</td>
        <td class="grade-cell-td">${inp(subId,'monthly4', g.monthly4??'')}</td>
        ${calcCell(bd.term2, hasM3M4, 'term2-cell')}
        <td class="calc-cell text-center">
          <span class="calc-badge annual-badge ${hasAny?(bd.annual>=50?'calc-pass':'calc-fail'):'calc-empty'} annual-cell">${hasAny?bd.annual:'—'}</span>
        </td>
        <td class="grade-cell-td ey-cell-td">${inp(subId,'endOfYear', g.endOfYear??'')}</td>
        <td class="text-center">
          <span class="calc-badge annual-badge ${bd.hasEY&&hasAny?(pass?'calc-pass':'calc-fail'):'calc-empty'} final-cell">${bd.hasEY&&hasAny?bd.finalResult:'—'}</span>
          <div style="margin-top:3px"><span class="chip ${bd.hasEY&&hasAny?(pass?'green':'red'):'gray'} result-cell">${bd.hasEY&&hasAny?(pass?'ناجح':'راسب'):'—'}</span></div>
        </td>
      </tr>`;
    }).join("");

    container.innerHTML = `
    <!-- رأس الطالب -->
    <div class="stu-grade-header">
      <button class="btn-secondary btn-sm" onclick="AdminUI.loadStudentsList()">◄ رجوع للقائمة</button>
      <div class="sgh-info">
        <div class="sgh-avatar">${esc(student.name.charAt(0))}</div>
        <div>
          <div class="sgh-name">${esc(student.name)}</div>
          <div class="sgh-meta">${secInfo ? esc(secInfo.className) + ' · ' + esc(secInfo.sectionName) : ''} · ${year}</div>
        </div>
      </div>
      <button class="btn-success btn-sm" onclick="AdminUI.saveStudentGrades('${studentId}')">💾 حفظ الدرجات</button>
    </div>

    <!-- جدول الدرجات -->
    <div class="card" style="margin-top:12px">
      <div class="table-wrapper grades-matrix-wrap">
        <table id="studentGradeTable" class="grades-matrix-table" data-sid="${studentId}">
          <thead>
            <tr>
              <th rowspan="2" style="min-width:110px;text-align:right;padding-right:10px">المادة</th>
              <th colspan="2" class="text-center th-group-1">الفصل الأول</th>
              <th rowspan="2" class="text-center calc-th" style="min-width:72px">معدل<br>ف1</th>
              <th rowspan="2" class="text-center th-group-mid" style="min-width:82px">نصف السنة<br><small>/100</small></th>
              <th colspan="2" class="text-center th-group-2">الفصل الثاني</th>
              <th rowspan="2" class="text-center calc-th" style="min-width:72px">معدل<br>ف2</th>
              <th rowspan="2" class="text-center annual-th" style="min-width:72px">السنوي</th>
              <th rowspan="2" class="text-center th-group-ey" style="min-width:82px">آخر السنة<br><small>/100</small></th>
              <th rowspan="2" class="text-center" style="min-width:72px">النتيجة</th>
            </tr>
            <tr>
              <th class="text-center th-group-1" style="min-width:78px">شهري 1<br><small>/100</small></th>
              <th class="text-center th-group-1" style="min-width:78px">شهري 2<br><small>/100</small></th>
              <th class="text-center th-group-2" style="min-width:78px">شهري 3<br><small>/100</small></th>
              <th class="text-center th-group-2" style="min-width:78px">شهري 4<br><small>/100</small></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="grade-legend">
        <span class="calc-badge calc-pass">✓</span> معدل ف1=(ش1+ش2)÷2 · معدل ف2=(ش3+ش4)÷2 · السنوي=(ف1+نصف+ف2)÷3 · <strong>النتيجة=(السنوي+آخرالسنة)÷2</strong>
      </div>
    </div>`;
  }

  function onGradeInput(inp) {
    const max = Number(inp.dataset.max);
    let val   = Number(inp.value);
    if (val > max) { val = max; inp.value = max; }
    if (val < 0)   { val = 0;   inp.value = 0; }
    inp.className = `grade-input grade-matrix-inp ${val >= 50 ? "pass" : "fail"}`;
    updateRowGrades(inp.closest("tr"));
  }

  function updateRowGrades(row) {
    if (!row) return;
    const get = key => {
      const el = row.querySelector(`[data-key="${key}"]`);
      return { val: Number(el?.value) || 0, filled: el?.value !== "" };
    };
    const m1  = get("monthly1"), m2 = get("monthly2");
    const mid = get("midterm");
    const m3  = get("monthly3"), m4 = get("monthly4");
    const ey  = get("endOfYear");
    const hasM1M2 = m1.filled || m2.filled;
    const hasMid  = mid.filled;
    const hasM3M4 = m3.filled || m4.filled;
    const hasAny  = hasM1M2 || hasMid || hasM3M4;

    const term1  = Math.round((m1.val + m2.val) / 2);
    const term2  = Math.round((m3.val + m4.val) / 2);
    // نفس صيغة calcGradeBreakdown: دائماً قسمة على 3
    const annual = Math.round((term1 + mid.val + term2) / 3);
    const hasEY      = ey.filled;
    const finalResult = hasEY ? Math.round((annual + ey.val) / 2) : 0;
    const pass        = hasAny && hasEY && isPass(finalResult);

    const setCalc = (sel, val, show, ok) => {
      const el = row.querySelector(sel);
      if (!el) return;
      el.textContent = show ? val : "—";
      const idCls = sel.slice(1);
      el.className = `calc-badge ${idCls.includes("annual") ? "annual-badge" : ""} ${show ? (ok ? "calc-pass" : "calc-fail") : "calc-empty"} ${idCls}`.replace(/\s+/g, " ").trim();
    };
    setCalc(".term1-cell",  term1,  hasM1M2, term1  >= 50);
    setCalc(".term2-cell",  term2,  hasM3M4, term2  >= 50);
    setCalc(".annual-cell", annual, hasAny,  annual >= 50);

    const fc = row.querySelector(".final-cell");
    if (fc) {
      fc.textContent = (hasAny && hasEY) ? finalResult : "—";
      fc.className   = `calc-badge annual-badge ${hasAny&&hasEY?(pass?"calc-pass":"calc-fail"):"calc-empty"} final-cell`;
    }
    const rc = row.querySelector(".result-cell");
    if (rc) { rc.textContent = hasAny&&hasEY?(pass?"ناجح":"راسب"):"—"; rc.className = `chip ${hasAny&&hasEY?(pass?"green":"red"):"gray"} result-cell`; }
  }

  function updateRowTotal(row) { updateRowGrades(row); }

  // حفظ درجات طالب واحد عبر كل المواد
  async function saveStudentGrades(studentId) {
    const year     = getCurrentYear();
    const subjects = DB.getSubjects();
    const table    = document.getElementById("studentGradeTable");
    if (!table) return;
    const rows = table.querySelectorAll("tbody tr");
    let saved = 0, notifCount = 0;

    for (const row of rows) {
      const subId = row.dataset.sub;
      if (!subId) continue;
      const get = key => {
        const el = row.querySelector(`[data-key="${key}"]`);
        return el?.value !== "" ? Number(el.value) || 0 : undefined;
      };
      const gradeData = {};
      ["monthly1","monthly2","midterm","monthly3","monthly4","endOfYear"].forEach(k => {
        const v = get(k); if (v !== undefined) gradeData[k] = v;
      });
      if (!Object.keys(gradeData).length) continue;

      await DB.saveGrade(year, studentId, subId, gradeData);

      const bd = calcGradeBreakdown(gradeData);
      // أرسل إشعار الرسوب فقط عند اكتمال آخر السنة (النتيجة النهائية)
      if (bd.hasEY && !isPass(bd.finalResult)) {
        const student = DB.getStudent(studentId);
        if (student?.parentUID) {
          await DB.sendNotif(student.parentUID,
            `❌ الطالب ${student.name} راسب في مادة ${subjects[subId]?.name || ""} · النهائي: ${bd.finalResult}/100`);
          notifCount++;
        }
      }
      saved++;
    }
    showToast(`تم حفظ ${saved} مادة${notifCount ? ` · ${notifCount} إشعار لولي الأمر` : ""}`, "success");
  }

  // دالة قديمة للتوافق مع التصدير (غير مستخدمة)
  async function saveGradesTable() { /* no-op: استخدم saveStudentGrades(studentId) مباشرة */ }
  function loadGradeTable() { loadStudentsList(); }

  /* ====================================================
     ATTENDANCE PAGE
     ==================================================== */
  function renderAttendance() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-attendance">
      <div class="page-header">
        <h2>📅 الحضور والغياب</h2>
        <button class="btn-secondary" onclick="Reports.exportAttendanceExcel()">📊 تصدير</button>
      </div>
      <div class="search-bar">
        <input type="date" class="filter-select" id="attDate" value="${todayStr()}" onchange="AdminUI.loadAttTable()">
        <select class="filter-select" id="attClassSel" onchange="AdminUI.loadAttSections()">
          <option value="">اختر الصف...</option>
          ${Object.entries(classes).map(([cid,c]) => `<option value="${cid}">${c.name}</option>`).join("")}
        </select>
        <select class="filter-select" id="attSecSel" onchange="AdminUI.loadAttTable()">
          <option value="">اختر الشعبة...</option>
        </select>
      </div>
      <div id="attContainer">
        <div class="empty-state"><div class="empty-icon">📅</div><p>اختر الصف والشعبة لتسجيل الحضور</p></div>
      </div>
    </div>`;
  }

  function loadAttSections() {
    const classId = document.getElementById("attClassSel")?.value;
    const secSel  = document.getElementById("attSecSel");
    if (!secSel) return;
    const secs = classId ? DB.getSections(classId) : {};
    secSel.innerHTML = `<option value="">اختر الشعبة...</option>` +
      Object.entries(secs).map(([sid,s]) => `<option value="${sid}">${esc(s.name)}</option>`).join("");
    document.getElementById("attContainer").innerHTML = `<div class="empty-state"><div class="empty-icon">📅</div><p>اختر الشعبة</p></div>`;
  }

  function loadAttTable() {
    const date      = document.getElementById("attDate")?.value || todayStr();
    const sectionId = document.getElementById("attSecSel")?.value;
    if (!sectionId) return;

    const year     = getCurrentYear();
    const students = DB.getStudentsBySection(sectionId);
    const existing = DB.getAttendance(year, date, sectionId);
    const container = document.getElementById("attContainer");
    if (!container) return;

    if (!students.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لا يوجد طلاب</p></div>`;
      return;
    }

    const presentCount = students.filter(s => existing[s.id] === "present").length;
    const absentCount  = students.filter(s => existing[s.id] === "absent").length;
    const excusedCount = students.filter(s => existing[s.id] === "excused").length;

    container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:12px">
      <div class="stat-card green"><div class="stat-icon">✅</div><div class="stat-value">${presentCount}</div><div class="stat-label">حاضر</div></div>
      <div class="stat-card red"><div class="stat-icon">❌</div><div class="stat-value">${absentCount}</div><div class="stat-label">غائب</div></div>
      <div class="stat-card blue"><div class="stat-icon">📋</div><div class="stat-value">${excusedCount}</div><div class="stat-label">مجاز</div></div>
    </div>
    <div class="card">
      <div class="card-header">
        <h3>كشف حضور ${formatDate(date)}</h3>
        <div class="flex gap-8">
          <button class="btn-success btn-sm" onclick="AdminUI.markAll('${sectionId}','${date}','present')">✅ حضور الكل</button>
          <button class="btn-danger btn-sm"  onclick="AdminUI.markAll('${sectionId}','${date}','absent')">❌ غياب الكل</button>
          <button class="btn-primary btn-sm" onclick="AdminUI.saveAttendance('${sectionId}','${date}')">💾 حفظ</button>
        </div>
      </div>
      <div class="table-wrapper">
        <table id="attTable">
          <thead><tr><th>#</th><th>اسم الطالب</th><th>حاضر</th><th>غائب</th><th>مجاز</th></tr></thead>
          <tbody>
            ${students.map((s, i) => {
              const status = existing[s.id] || "present";
              return `<tr data-sid="${s.id}">
                <td>${i+1}</td>
                <td><strong>${esc(s.name)}</strong></td>
                <td><button class="attend-btn ${status==='present'?'present':''}"  onclick="AdminUI.setAttend(this,'present')">حاضر</button></td>
                <td><button class="attend-btn ${status==='absent'?'absent':''}"   onclick="AdminUI.setAttend(this,'absent')">غائب</button></td>
                <td><button class="attend-btn ${status==='excused'?'excused':''}" onclick="AdminUI.setAttend(this,'excused')">مجاز</button></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  function setAttend(btn, status) {
    const row = btn.closest("tr");
    row.querySelectorAll(".attend-btn").forEach(b => b.className = "attend-btn");
    btn.className = `attend-btn ${status}`;
  }

  function markAll(sectionId, date, status) {
    document.querySelectorAll("#attTable tbody tr").forEach(row => {
      const btns = row.querySelectorAll(".attend-btn");
      btns.forEach(b => b.className = "attend-btn");
      const map = { present: 0, absent: 1, excused: 2 };
      if (btns[map[status]]) btns[map[status]].className = `attend-btn ${status}`;
    });
  }

  async function saveAttendance(sectionId, date) {
    const year = getCurrentYear();
    const records = {};
    document.querySelectorAll("#attTable tbody tr").forEach(row => {
      const sid = row.dataset.sid;
      const active = row.querySelector(".attend-btn.present") ||
                     row.querySelector(".attend-btn.absent")  ||
                     row.querySelector(".attend-btn.excused");
      if (sid && active) {
        records[sid] = active.classList.contains("present")  ? "present" :
                       active.classList.contains("absent")   ? "absent"  : "excused";
      }
    });
    await DB.saveBulkAttendance(year, date, sectionId, records);

    // تنبيهات تلقائية: إشعار ولي الأمر عند الغياب
    let notifCount = 0;
    for (const [sid, status] of Object.entries(records)) {
      if (status === "absent") {
        const student = DB.getStudent(sid);
        if (student?.parentUID) {
          const formattedDate = formatDate(date);
          await DB.sendNotif(student.parentUID,
            `⚠ غياب الطالب ${student.name} بتاريخ ${formattedDate}`);
          notifCount++;
        }
      }
    }

    showToast(`تم حفظ كشف الحضور${notifCount ? ` - أُرسل ${notifCount} إشعار لأولياء الأمور` : ""}`, "success");
    loadAttTable();
  }

  /* ====================================================
     SCHEDULE PAGE - جدول الحصص الأسبوعي
     ==================================================== */
  function renderSchedule() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-schedule">
      <div class="page-header">
        <h2>🗓 جدول الحصص الأسبوعي</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn-primary"   onclick="AdminUI.showAutoScheduleModal()">🔧 توليد تلقائي</button>
          <button class="btn-secondary" onclick="AdminUI.showFullSchoolScheduleModal()">🏫 جدول المدرسة الكامل</button>
          <button class="btn-secondary" onclick="AdminUI.exportFullScheduleExcel()">📊 تصدير Excel الكامل</button>
        </div>
      </div>
      <div class="search-bar">
        <select class="filter-select" id="schClassSel" onchange="AdminUI.loadSchSections()">
          <option value="">اختر الصف...</option>
          ${Object.entries(classes).map(([cid,c])=>`<option value="${cid}">${c.name}</option>`).join("")}
        </select>
        <select class="filter-select" id="schSecSel" onchange="AdminUI.loadScheduleTable()">
          <option value="">اختر الشعبة...</option>
        </select>
      </div>
      <div id="scheduleContainer">
        <div class="empty-state"><div class="empty-icon">🗓</div><p>اختر الصف والشعبة لعرض الجدول</p></div>
      </div>
    </div>`;
  }

  function loadSchSections() {
    const classId = document.getElementById("schClassSel")?.value;
    const sel     = document.getElementById("schSecSel");
    if (!sel) return;
    sel.innerHTML = `<option value="">اختر الشعبة...</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s])=>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
    document.getElementById("scheduleContainer").innerHTML =
      `<div class="empty-state"><div class="empty-icon">🗓</div><p>اختر الشعبة</p></div>`;
  }

  function loadScheduleTable() {
    const sectionId = document.getElementById("schSecSel")?.value;
    if (!sectionId) return;
    const schedule = DB.getSchedule(sectionId);
    const subjects = DB.getSubjects();
    const users    = DB.getUsers();
    const container = document.getElementById("scheduleContainer");
    if (!container) return;

    const headerCells = SCHOOL_DAYS.map(d => `<th>${d}</th>`).join("");
    const bodyRows = SCHOOL_PERIODS.map(p => {
      const cells = SCHOOL_DAYS.map(d => {
        const key  = `${d}_${p}`;
        const cell = schedule[key];
        const sub  = cell ? DB.getSubject(cell.subjectId) : null;
        const tch  = cell ? users[cell.teacherId] : null;
        return `<td>
          <div class="schedule-cell ${cell?'filled':''}"
               onclick="AdminUI.openScheduleCell('${sectionId}','${d}',${p},'${cell?.subjectId||""}','${cell?.teacherId||""}')">
            ${cell && sub
              ? `<span class="schedule-cell-sub">${esc(sub.name)}</span>
                 <span class="schedule-cell-teacher">${esc(tch?.name||"")}</span>`
              : `<span class="schedule-cell-empty">+</span>`}
          </div>
        </td>`;
      }).join("");
      return `<tr>
        <td style="background:var(--gray-50);text-align:center">
          <span class="period-label">حصة ${p}</span>
        </td>
        ${cells}
      </tr>`;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>الجدول الأسبوعي</h3>
          <button class="btn-danger btn-sm" onclick="AdminUI.clearSectionSchedule('${sectionId}')">🗑 مسح الجدول</button>
        </div>
        <div class="card-body p-0">
          <div class="table-wrapper">
            <table class="schedule-table">
              <thead>
                <tr>
                  <th style="min-width:70px">الحصة</th>
                  ${headerCells}
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
            </table>
          </div>
        </div>
      </div>`;
  }

  function openScheduleCell(sectionId, day, period, currentSubId, currentTchId) {
    const subjects = DB.getSubjects();
    const teachers = Object.entries(DB.getUsers()).filter(([,u])=>u.role===ROLES.TEACHER);
    openModal(`${day} - حصة ${period}`, `
      <div class="form-group">
        <label>المادة</label>
        <select id="schSubSel">
          <option value="">-- فارغة --</option>
          ${Object.entries(subjects).map(([id,s])=>
            `<option value="${id}" ${id===currentSubId?"selected":""}>${esc(s.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>المدرس</label>
        <select id="schTchSel">
          <option value="">-- اختر --</option>
          ${teachers.map(([uid,u])=>
            `<option value="${uid}" ${uid===currentTchId?"selected":""}>${esc(u.name)}</option>`).join("")}
        </select>
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary",
        action: `AdminUI.saveScheduleCell('${sectionId}','${day}',${period})` },
      { label: "إلغاء",  cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function saveScheduleCell(sectionId, day, period) {
    const subjectId = document.getElementById("schSubSel")?.value || "";
    const teacherId = document.getElementById("schTchSel")?.value || "";
    await DB.saveScheduleCell(sectionId, day, period, subjectId, teacherId);
    closeModalForce();
    loadScheduleTable();
    showToast("تم حفظ الحصة", "success");
  }

  function clearSectionSchedule(sectionId) {
    confirmAction("مسح جدول هذه الشعبة كاملاً؟", () => {
      DB.clearSchedule(sectionId);
      loadScheduleTable();
      showToast("تم مسح الجدول", "success");
    });
  }

  function exportScheduleExcel() {
    const sectionId = document.getElementById("schSecSel")?.value;
    if (!sectionId) { showToast("اختر الشعبة أولاً", "error"); return; }
    const schedule = DB.getSchedule(sectionId);
    const subjects = DB.getSubjects();
    const users    = DB.getUsers();
    const header   = ["الحصة", ...SCHOOL_DAYS];
    const rows     = [header];
    SCHOOL_PERIODS.forEach(p => {
      const row = [`حصة ${p}`];
      SCHOOL_DAYS.forEach(d => {
        const cell = schedule[`${d}_${p}`];
        const sub  = cell ? DB.getSubject(cell.subjectId)?.name || "" : "";
        const tch  = cell ? users[cell.teacherId]?.name || "" : "";
        row.push(sub ? `${sub}${tch?" - "+tch:""}` : "");
      });
      rows.push(row);
    });
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل", "warning"); return; }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = rows[0].map(() => ({ wch: 20 }));
    XLSX.utils.book_append_sheet(wb, ws, "الجدول");
    XLSX.writeFile(wb, `جدول_الحصص_${getCurrentYear()}.xlsx`);
    showToast("تم تصدير الجدول", "success");
  }

  /* ====================================================
     AUTO SCHEDULE - توليد جدول الحصص تلقائياً
     ==================================================== */
  function showAutoScheduleModal() {
    const users    = DB.getUsers();
    const subjects = DB.getSubjects();
    const classes  = DB.getClasses();

    const teachers = Object.entries(users).filter(([, u]) => u.role === ROLES.TEACHER);
    const subList  = Object.entries(subjects);
    const secList  = [];
    Object.entries(classes).forEach(([, cls]) => {
      Object.entries(cls.sections || {}).forEach(([sid, sec]) => {
        secList.push({ secId: sid, secName: `${esc(cls.name)} - ${esc(sec.name)}` });
      });
    });

    if (!teachers.length) { showToast("لا يوجد مدرسون في النظام", "warning"); return; }
    if (!subList.length)  { showToast("لا توجد مواد في النظام", "warning"); return; }
    if (!secList.length)  { showToast("لا توجد شعب في النظام", "warning"); return; }

    // store for _addAssignRow
    window._autoSchedMeta = { teachers, subList, secList, usersMap: Object.fromEntries(teachers), subjMap: subjects };

    // Pre-populate from teacher profiles (teacher.subjectId + teacher.sectionIds)
    const teacherOpts = teachers.map(([uid, u]) => `<option value="${uid}">${esc(u.name)}</option>`).join("");
    const subjOpts    = subList.map(([sid, s]) => `<option value="${sid}">${esc(s.name)}</option>`).join("");
    const secOpts     = secList.map(s => `<option value="${s.secId}">${s.secName}</option>`).join("");

    const preRows = [];
    teachers.forEach(([uid, u]) => {
      (u.sectionIds || []).forEach(secId => {
        if (!secList.find(s => s.secId === secId)) return;
        preRows.push({ teacherId: uid, subjectId: u.subjectId || "", secId, periods: 4 });
      });
    });

    function makeRow(r) {
      const mkSel = (f, opts, val) =>
        `<select class="form-control as-sel" data-f="${f}" style="min-width:110px">` +
        opts.replace(`value="${val}"`, `value="${val}" selected`) + `</select>`;
      return `<tr>
        <td>${mkSel("teacherId", teacherOpts, r.teacherId)}</td>
        <td>${mkSel("subjectId", subjOpts, r.subjectId)}</td>
        <td>${mkSel("secId", secOpts, r.secId)}</td>
        <td><input type="number" class="form-control as-sel" data-f="periods"
                   min="1" max="6" value="${r.periods}"
                   style="width:60px;text-align:center;display:inline-block"></td>
        <td><button class="btn-danger btn-sm" onclick="this.closest('tr').remove()" title="حذف">🗑</button></td>
      </tr>`;
    }

    const initRows = preRows.length
      ? preRows.map(makeRow).join("")
      : `<tr id="emptyRow"><td colspan="5" style="text-align:center;color:var(--gray-400);padding:12px">
           اضغط <b>+ إضافة سطر</b> لإضافة تكليف
         </td></tr>`;

    // store opts for _addAssignRow
    window._autoSchedOpts = { teacherOpts, subjOpts, secOpts, makeRow };

    openModal("🔧 توليد جدول حصص تلقائي", `
      <p style="color:var(--gray-600);margin-bottom:10px">
        لكل مدرس أضف سطراً لكل شعبة يُدرّسها: اختر المدرس، المادة، الشعبة، وعدد الحصص الأسبوعية.
        <br><small style="color:var(--gray-400)">مدرس واحد يمكنه تدريس مواد مختلفة لشعب مختلفة — أضف سطراً منفصلاً لكل تركيبة.</small>
      </p>
      <div class="table-wrapper" style="max-height:380px;overflow-y:auto">
        <table class="data-table">
          <thead><tr>
            <th>المدرس</th><th>المادة</th><th>الصف / الشعبة</th><th>حصص/أسبوع</th><th></th>
          </tr></thead>
          <tbody id="assignBody">${initRows}</tbody>
        </table>
      </div>
      <div style="margin-top:10px">
        <button class="btn-secondary btn-sm" onclick="AdminUI._addAssignRow()">+ إضافة سطر</button>
      </div>
    `, [
      { label: "⚡ توليد الجدول", cls: "btn-primary",   action: "AdminUI.runAutoSchedule()" },
      { label: "إلغاء",          cls: "btn-secondary", action: "closeModalForce()" }
    ], "xl");
  }

  function _addAssignRow() {
    const opts = window._autoSchedOpts;
    if (!opts) return;
    document.getElementById("emptyRow")?.remove();
    const tbody = document.getElementById("assignBody");
    if (!tbody) return;
    const meta     = window._autoSchedMeta || {};
    const teachers = meta.teachers || [];
    const subList  = meta.subList  || [];
    const secList  = meta.secList  || [];
    tbody.insertAdjacentHTML("beforeend", opts.makeRow({
      teacherId: teachers[0]?.[0]  || "",
      subjectId: subList[0]?.[0]   || "",
      secId:     secList[0]?.secId || "",
      periods:   4
    }));
  }

  function runAutoSchedule() {
    const tbody = document.getElementById("assignBody");
    if (!tbody) return;
    const meta = window._autoSchedMeta || {};
    const { usersMap = {}, subjMap = {} } = meta;
    const secNames = {};
    (meta.secList || []).forEach(s => { secNames[s.secId] = s.secName; });

    const assignments = [];
    tbody.querySelectorAll("tr").forEach(tr => {
      const get = f => tr.querySelector(`[data-f="${f}"]`)?.value || "";
      const teacherId = get("teacherId");
      const subjectId = get("subjectId");
      const secId     = get("secId");
      const count     = Math.min(6, Math.max(1, parseInt(get("periods")) || 4));
      if (!teacherId || !subjectId || !secId) return;
      assignments.push({
        uid:         teacherId,
        teacherName: usersMap[teacherId]?.name || teacherId,
        subjectId,
        subjName:    subjMap[subjectId]?.name  || subjectId,
        secId,
        secName:     secNames[secId] || secId,
        count
      });
    });

    if (!assignments.length) { showToast("أضف تكليفاً واحداً على الأقل", "warning"); return; }

    const result = _generateAutoSchedule(assignments);
    if (!result.ok) showToast("⚠ لم يُكتمل الجدول بالكامل: " + result.msg, "warning", 6000);
    _showSchedulePreview(result.schedule, assignments, result.ok);
  }

  function _generateAutoSchedule(assignments) {
    const days    = SCHOOL_DAYS;
    const periods = SCHOOL_PERIODS;
    const schedule = {};

    function shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    const allSlots = days.flatMap(d => periods.map(p => [d, p]));
    const sorted   = [...assignments].sort((a, b) => b.count - a.count);

    let bestFailed = null;

    for (let attempt = 0; attempt < 15; attempt++) {
      const localSched  = {};
      const localBusy   = {};
      const attemptFail = [];

      for (const asgn of shuffle(sorted)) {
        const { uid: tid, subjectId, secId, count } = asgn;
        if (!localSched[secId])  localSched[secId]  = {};
        if (!localBusy[tid])     localBusy[tid]      = new Set();

        let placed = 0;
        for (const [d, p] of shuffle(allSlots)) {
          if (placed >= count) break;
          const key = `${d}_${p}`;
          if (localBusy[tid].has(key))    continue; // مدرس مشغول
          if (localSched[secId][key])     continue; // شعبة مشغولة
          // لا أكثر من حصتين لنفس المادة في اليوم
          const daySubj = periods.filter(pp => localSched[secId][`${d}_${pp}`]?.subjectId === subjectId).length;
          if (daySubj >= 2) continue;

          localSched[secId][key] = { subjectId, teacherId: tid };
          localBusy[tid].add(key);
          placed++;
        }

        if (placed < count) {
          attemptFail.push(`${asgn.teacherName} / ${asgn.secName} (طلب ${count}، وُضع ${placed})`);
        }
      }

      if (!attemptFail.length) {
        return { ok: true, msg: "", schedule: localSched };
      }
      if (bestFailed === null || attemptFail.length < bestFailed.length) {
        bestFailed = attemptFail;
        Object.keys(schedule).forEach(k => delete schedule[k]);
        Object.assign(schedule, localSched);
      }
    }

    return { ok: false, msg: bestFailed.join(" | "), schedule };
  }

  /* --- مساعد: قائمة الشعب مرتبة من DB --- */
  function _getOrderedSections() {
    const sections = [];
    Object.entries(DB.getClasses()).forEach(([, cls]) => {
      Object.entries(cls.sections || {}).forEach(([sid, sec]) => {
        sections.push({ secId: sid, clsName: cls.name, secName: sec.name });
      });
    });
    return sections;
  }

  /* --- بناء HTML جدول المدرسة الكامل (جميع الشعب أفقياً، الحصص عمودياً) --- */
  function _buildSchoolScheduleHTML(schedule, filterSecIds) {
    const subjects = DB.getSubjects();
    const users    = DB.getUsers();
    let sections   = _getOrderedSections();
    if (filterSecIds?.length) sections = sections.filter(s => filterSecIds.includes(s.secId));
    if (!sections.length) return `<p style="text-align:center;color:var(--gray-400);padding:20px">لا توجد شعب</p>`;

    // ألوان للصفوف
    const palette = ["#1a56db","#0891b2","#059669","#7c3aed","#dc2626","#d97706","#db2777","#0d9488"];
    const clsColor = {};
    let ci = 0;
    sections.forEach(s => { if (!clsColor[s.clsName]) clsColor[s.clsName] = palette[ci++ % palette.length]; });

    const dayTabsHtml = SCHOOL_DAYS.map((day, i) =>
      `<button class="sched-day-tab ${i===0?"active":""}" onclick="AdminUI._switchSchedDayTab(this,${i})">${day}</button>`
    ).join("");

    const dayPanelsHtml = SCHOOL_DAYS.map((day, di) => {
      const headerCols = sections.map(s => {
        const c = clsColor[s.clsName];
        return `<th class="sched-sec-head" style="border-top:3px solid ${c}">
          <div style="color:${c};font-size:10px;font-weight:700">${s.clsName}</div>
          <div style="color:#1e293b;font-size:12px;font-weight:600">${s.secName}</div>
        </th>`;
      }).join("");

      const bodyRows = SCHOOL_PERIODS.map(p => {
        const cells = sections.map(s => {
          const cell = schedule[s.secId]?.[`${day}_${p}`];
          const sub  = cell ? (subjects[cell.subjectId]?.name || "") : "";
          const tch  = cell ? (users[cell.teacherId]?.name   || "") : "";
          return `<td class="sched-cell${cell?" sched-filled":""}">
            ${cell
              ? `<span class="sched-sub">${esc(sub)}</span><span class="sched-tch">${esc(tch)}</span>`
              : `<span class="sched-empty">—</span>`}
          </td>`;
        }).join("");
        return `<tr>
          <td class="sched-period-cell">حصة ${p}</td>
          ${cells}
        </tr>`;
      }).join("");

      return `<div class="sched-day-panel${di===0?"":" hidden"}" data-day-idx="${di}">
        <div style="overflow-x:auto">
          <table class="school-sched-table">
            <thead><tr>
              <th class="sched-period-head">الحصة</th>${headerCols}
            </tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
      </div>`;
    }).join("");

    return `<div class="sched-day-tabs">${dayTabsHtml}</div>${dayPanelsHtml}`;
  }

  function _switchSchedDayTab(btn, idx) {
    btn.closest(".sched-day-tabs").querySelectorAll(".sched-day-tab")
       .forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".sched-day-panel")
            .forEach(p => p.classList.toggle("hidden", parseInt(p.dataset.dayIdx) !== idx));
  }

  function _showSchedulePreview(schedule, assignments, isComplete) {
    const banner = isComplete
      ? `<div class="exempt-info-banner" style="background:#dcfce7;color:#166534;margin-bottom:12px">✅ تم توليد الجدول بنجاح لجميع الشعب</div>`
      : `<div class="exempt-info-banner" style="background:#fef9c3;color:#854d0e;margin-bottom:12px">⚠ الجدول غير مكتمل — بعض الحصص لم تُوضع بسبب تعارض المدرسين</div>`;

    const filterSecIds = [...new Set(assignments.map(a => a.secId))];
    window._pendingAutoSchedule = schedule;

    openModal("📋 معاينة الجدول التلقائي",
      banner + _buildSchoolScheduleHTML(schedule, filterSecIds),
      [
        { label: "💾 حفظ الجدول",    cls: "btn-primary",   action: "AdminUI.saveAutoSchedule()" },
        { label: "🔄 إعادة التوليد", cls: "btn-secondary", action: "AdminUI.runAutoSchedule()" },
        { label: "إلغاء",            cls: "btn-secondary", action: "closeModalForce()" }
      ], "xl");
  }

  /* --- جدول المدرسة الكامل (من بيانات DB الحالية) --- */
  function showFullSchoolScheduleModal() {
    const sections = _getOrderedSections();
    if (!sections.length) { showToast("لا توجد شعب في النظام", "warning"); return; }
    const schedule = {};
    sections.forEach(s => { schedule[s.secId] = DB.getSchedule(s.secId); });
    openModal("🏫 جدول المدرسة الكامل",
      _buildSchoolScheduleHTML(schedule),
      [
        { label: "📊 تصدير Excel", cls: "btn-secondary", action: "AdminUI.exportFullScheduleExcel()" },
        { label: "إغلاق",          cls: "btn-secondary", action: "closeModalForce()" }
      ], "xl");
  }

  function exportFullScheduleExcel() {
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل", "warning"); return; }
    const sections = _getOrderedSections();
    const schedule = {};
    sections.forEach(s => { schedule[s.secId] = DB.getSchedule(s.secId); });
    const subjects = DB.getSubjects();
    const users    = DB.getUsers();
    const wb       = XLSX.utils.book_new();

    SCHOOL_DAYS.forEach(day => {
      const header = ["الحصة", ...sections.map(s => `${s.clsName} - ${s.secName}`)];
      const rows   = [header];
      SCHOOL_PERIODS.forEach(p => {
        const row = [`حصة ${p}`];
        sections.forEach(s => {
          const cell = schedule[s.secId]?.[`${day}_${p}`];
          const sub  = cell ? (subjects[cell.subjectId]?.name || "") : "";
          const tch  = cell ? (users[cell.teacherId]?.name   || "") : "";
          row.push(sub ? (tch ? `${sub} - ${tch}` : sub) : "");
        });
        rows.push(row);
      });
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = rows[0].map(() => ({ wch: 20 }));
      XLSX.utils.book_append_sheet(wb, ws, day);
    });

    XLSX.writeFile(wb, `جدول_المدرسة_الكامل_${getCurrentYear()}.xlsx`);
    showToast("تم تصدير جدول المدرسة الكامل", "success");
  }

  async function saveAutoSchedule() {
    const schedule = window._pendingAutoSchedule;
    if (!schedule) return;
    confirmAction("هل تريد حفظ هذا الجدول؟ سيتم استبدال جداول الشعب المحددة.", () => {
      DB.saveFullSchedule(schedule);
      closeModalForce();
      showToast("✅ تم حفظ الجدول التلقائي بنجاح", "success");
      loadScheduleTable();
    });
  }

  /* ====================================================
     TEACHER ATTENDANCE - دوام المدرسين
     ==================================================== */
  function renderTeacherAttendance() {
    const teachers = Object.entries(DB.getUsers()).filter(([,u])=>u.role===ROLES.TEACHER);
    return `
    <div class="page active" id="page-teacher-att">
      <div class="page-header">
        <h2>👨‍🏫 دوام المدرسين</h2>
        <button class="btn-secondary" onclick="AdminUI.exportTeacherAttExcel()">📊 تصدير Excel</button>
      </div>
      <div class="search-bar">
        <input type="date" class="filter-select" id="tchAttDate" value="${todayStr()}"
               onchange="AdminUI.loadTeacherAttTable()">
        <button class="btn-primary btn-sm" onclick="AdminUI.loadTeacherAttTable()">عرض</button>
      </div>
      <div id="tchAttContainer">
        ${_renderTeacherAttTable(todayStr(), teachers)}
      </div>
    </div>`;
  }

  function _renderTeacherAttTable(date, teachers) {
    if (!teachers.length) return `<div class="empty-state"><div class="empty-icon">👨‍🏫</div><p>لا يوجد مدرسون</p></div>`;
    const year    = getCurrentYear();
    const records = DB.getTeacherAttendance(year, date);

    const presentCount = teachers.filter(([uid]) => records[uid] === "present").length;
    const absentCount  = teachers.filter(([uid]) => records[uid] === "absent").length;
    const excusedCount = teachers.filter(([uid]) => records[uid] === "excused").length;

    return `
      <div class="stats-grid" style="margin-bottom:12px">
        <div class="stat-card green"><div class="stat-icon">✅</div><div class="stat-value">${presentCount}</div><div class="stat-label">حاضر</div></div>
        <div class="stat-card red"><div class="stat-icon">❌</div><div class="stat-value">${absentCount}</div><div class="stat-label">غائب</div></div>
        <div class="stat-card blue"><div class="stat-icon">📋</div><div class="stat-value">${excusedCount}</div><div class="stat-label">مجاز</div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <h3>كشف دوام ${formatDate(date)}</h3>
          <div class="flex gap-8">
            <button class="btn-success btn-sm" onclick="AdminUI.markAllTeachers('present')">✅ حضور الكل</button>
            <button class="btn-danger btn-sm"  onclick="AdminUI.markAllTeachers('absent')">❌ غياب الكل</button>
            <button class="btn-primary btn-sm" onclick="AdminUI.saveTeacherAtt()">💾 حفظ</button>
          </div>
        </div>
        <div class="table-wrapper">
          <table id="tchAttTable">
            <thead><tr><th>#</th><th>اسم المدرس</th><th>المادة</th><th>حاضر</th><th>غائب</th><th>مجاز</th></tr></thead>
            <tbody>
              ${teachers.map(([uid, u], i) => {
                const subIds = u.subjectIds?.length ? u.subjectIds : (u.subjectId ? [u.subjectId] : []);
                const subNames = subIds.map(id => DB.getSubject(id)?.name).filter(Boolean).join("، ") || "-";
                const status = records[uid] || "present";
                return `<tr data-uid="${uid}">
                  <td>${i+1}</td>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td>${esc(subNames)}</td>
                  <td><button class="attend-btn ${status==='present'?'present':''}"  onclick="AdminUI.setAttend(this,'present')">حاضر</button></td>
                  <td><button class="attend-btn ${status==='absent'?'absent':''}"   onclick="AdminUI.setAttend(this,'absent')">غائب</button></td>
                  <td><button class="attend-btn ${status==='excused'?'excused':''}" onclick="AdminUI.setAttend(this,'excused')">مجاز</button></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function loadTeacherAttTable() {
    const date     = document.getElementById("tchAttDate")?.value || todayStr();
    const teachers = Object.entries(DB.getUsers()).filter(([,u])=>u.role===ROLES.TEACHER);
    const container = document.getElementById("tchAttContainer");
    if (container) container.innerHTML = _renderTeacherAttTable(date, teachers);
  }

  function markAllTeachers(status) {
    document.querySelectorAll("#tchAttTable tbody tr").forEach(row => {
      const btns = row.querySelectorAll(".attend-btn");
      btns.forEach(b => b.className = "attend-btn");
      const map = { present: 0, absent: 1, excused: 2 };
      if (btns[map[status]]) btns[map[status]].className = `attend-btn ${status}`;
    });
  }

  async function saveTeacherAtt() {
    const date    = document.getElementById("tchAttDate")?.value || todayStr();
    const year    = getCurrentYear();
    const records = {};
    document.querySelectorAll("#tchAttTable tbody tr").forEach(row => {
      const uid    = row.dataset.uid;
      const active = row.querySelector(".attend-btn.present") ||
                     row.querySelector(".attend-btn.absent")  ||
                     row.querySelector(".attend-btn.excused");
      if (uid && active) {
        records[uid] = active.classList.contains("present")  ? "present" :
                       active.classList.contains("absent")   ? "absent"  : "excused";
      }
    });
    await DB.saveTeacherAttendance(year, date, records);
    showToast("تم حفظ كشف دوام المدرسين", "success");
    loadTeacherAttTable();
  }

  function exportTeacherAttExcel() {
    const year    = getCurrentYear();
    const teachers = Object.entries(DB.getUsers()).filter(([,u])=>u.role===ROLES.TEACHER);
    const attAll  = DB.lsGet(LS_KEYS.TEACHER_ATT) || {};
    const dates   = Object.keys(attAll[year] || {}).sort();
    if (!dates.length) { showToast("لا توجد بيانات دوام", "warning"); return; }
    const header  = ["#","اسم المدرس","المادة",...dates,"حاضر","غائب","مجاز"];
    const rows    = [header];
    teachers.forEach(([uid, u], i) => {
      const subIds2 = u.subjectIds?.length ? u.subjectIds : (u.subjectId ? [u.subjectId] : []);
      const subNames2 = subIds2.map(id => DB.getSubject(id)?.name).filter(Boolean).join("، ") || "";
      let p=0, a=0, e=0;
      const row = [i+1, u.name, subNames2];
      dates.forEach(d => {
        const st = attAll[year][d]?.[uid] || "";
        row.push(ATTEND_LABELS[st]||"-");
        if (st==="present") p++;
        else if (st==="absent") a++;
        else if (st==="excused") e++;
      });
      row.push(p,a,e);
      rows.push(row);
    });
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل","warning"); return; }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = rows[0].map((_, i) => ({ wch: i < 3 ? 18 : 10 }));
    XLSX.utils.book_append_sheet(wb, ws, "الدوام");
    XLSX.writeFile(wb, `دوام_المدرسين_${year}.xlsx`);
    showToast("تم التصدير", "success");
  }

  /* ====================================================
     REPORTS PAGE
     ==================================================== */
  function renderReports() {
    return `
    <div class="page active" id="page-reports">
      <div class="page-header"><h2>📊 التقارير</h2></div>
      <div class="grid-2">
        <div class="card" style="cursor:pointer" onclick="Reports.exportStudentsExcel()">
          <div class="card-body text-center">
            <div style="font-size:40px;margin-bottom:10px">📊</div>
            <div class="fw-bold">قائمة الطلاب</div>
            <div class="text-muted text-sm">تصدير Excel</div>
          </div>
        </div>
        <div class="card" style="cursor:pointer" onclick="Reports.showGradeReportOptions()">
          <div class="card-body text-center">
            <div style="font-size:40px;margin-bottom:10px">📝</div>
            <div class="fw-bold">كشف الدرجات</div>
            <div class="text-muted text-sm">PDF / Excel</div>
          </div>
        </div>
        <div class="card" style="cursor:pointer" onclick="Reports.showAttendanceReport()">
          <div class="card-body text-center">
            <div style="font-size:40px;margin-bottom:10px">📅</div>
            <div class="fw-bold">تقرير الغياب</div>
            <div class="text-muted text-sm">Excel شهري</div>
          </div>
        </div>
        <div class="card" style="cursor:pointer" onclick="Reports.showCertificateOptions()">
          <div class="card-body text-center">
            <div style="font-size:40px;margin-bottom:10px">🏆</div>
            <div class="fw-bold">شهادة النتائج</div>
            <div class="text-muted text-sm">PDF لكل طالب</div>
          </div>
        </div>
        <div class="card" style="cursor:pointer;border:2px solid var(--primary)" onclick="App.navigate('section-results')">
          <div class="card-body text-center">
            <div style="font-size:40px;margin-bottom:10px">📋</div>
            <div class="fw-bold" style="color:var(--primary)">نتائج الشعبة</div>
            <div class="text-muted text-sm">كشف نتائج كامل + Excel + PDF</div>
          </div>
        </div>
      </div>
      <!-- رسم بياني -->
      <div class="card">
        <div class="card-header"><h3>إحصائيات النجاح والرسوب</h3></div>
        <div class="card-body">
          <div class="chart-container">
            <canvas id="statsChart"></canvas>
          </div>
        </div>
      </div>

      <!-- نسخ احتياطي -->
      <div class="card">
        <div class="card-header">
          <h3>💾 النسخ الاحتياطي والاسترداد</h3>
        </div>
        <div class="card-body" style="padding:20px">
          <div class="backup-row">
            <div class="backup-item">
              <div class="backup-icon">📥</div>
              <div class="backup-title">تنزيل نسخة احتياطية</div>
              <div class="backup-desc">تصدير جميع البيانات كملف JSON يمكن حفظه على جهازك</div>
              <button class="btn-primary btn-sm" onclick="AdminUI.downloadBackup()">تنزيل الآن</button>
            </div>
            <div class="backup-item">
              <div class="backup-icon">📤</div>
              <div class="backup-title">استرداد نسخة احتياطية</div>
              <div class="backup-desc">استيراد بيانات من ملف JSON - سيستبدل البيانات الحالية</div>
              <button class="btn-secondary btn-sm" onclick="document.getElementById('restoreFileInput').click()">اختر ملف</button>
              <input type="file" id="restoreFileInput" accept=".json" style="display:none"
                     onchange="AdminUI.restoreBackup(this)">
            </div>
          </div>
        </div>
      </div>

    </div>`;
  }

  /* ====================================================
     PARENTS PAGE
     ==================================================== */
  function renderParents() {
    const parents = Object.entries(DB.getUsers()).filter(([,u]) => u.role === ROLES.PARENT);
    return `
    <div class="page active" id="page-parents">
      <div class="page-header">
        <h2>👨‍👩‍👦 أولياء الأمور</h2>
        <button class="btn-primary" onclick="AdminUI.showUserModal('parent')">+ إضافة ولي أمر</button>
      </div>
      <div class="card">
        <div class="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>الاسم</th><th>البريد</th><th>الهاتف</th><th>الطالب</th><th>الإجراءات</th></tr></thead>
            <tbody>
              ${parents.length ? parents.map(([uid, u], i) => {
                const student = DB.getStudent(u.studentId || "");
                return `<tr>
                  <td>${i+1}</td>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td>${esc(u.email)}</td>
                  <td>${u.phone ? esc(u.phone) : "-"}</td>
                  <td>${student ? esc(student.name) : "-"}</td>
                  <td>
                    <div class="table-actions">
                      <button class="btn-icon success" onclick="AdminUI.showUserModal('parent','${uid}')">✏️</button>
                      <button class="btn-icon" onclick="AdminUI.sendNotifModal('${uid}')">🔔</button>
                      <button class="btn-icon danger" onclick="AdminUI.deleteUserAccount('${uid}')">🗑️</button>
                    </div>
                  </td>
                </tr>`;
              }).join("") : `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">👨‍👩‍👦</div><p>لا يوجد أولياء أمور</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     NETWORK SHARE PAGE - مشاركة الوصول عبر الشبكة
     ==================================================== */
  function renderNetworkShare() {
    const settings = DB.getSettings();
    const isElectron = window.location.protocol === 'file:';

    // جلب IP من الـ backend
    let ipHtml = '<div class="spinner" style="margin:20px auto"></div>';

    setTimeout(async () => {
      const el = document.getElementById('network-ip-section');
      if (!el) return;
      try {
        const r = await fetch('http://127.0.0.1:3000/api/health');
        const data = await r.json();
        const ips = data.networkIPs || [];
        const port = data.port || 3000;

        if (!ips.length) {
          el.innerHTML = `<div class="alert alert-warning">⚠️ التطبيق يعمل على الجهاز المحلي فقط — تأكد من اتصال الجهاز بالشبكة</div>`;
          return;
        }

        el.innerHTML = ips.map(ip => `
          <div class="network-ip-card">
            <div class="network-ip-label">عنوان الدخول للمدرسين وأولياء الأمور:</div>
            <div class="network-ip-url">http://${esc(ip)}:${port}</div>
            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
              <button class="btn btn-primary btn-sm" onclick="navigator.clipboard.writeText('http://${esc(ip)}:${port}').then(()=>showToast('تم نسخ الرابط','success'))">
                📋 نسخ الرابط
              </button>
              <div id="qr-${esc(ip)}" style="margin-top:8px"></div>
            </div>
          </div>
        `).join('');

        // رسم QR codes
        ips.forEach(ip => {
          const url = `http://${ip}:${port}`;
          const qrEl = document.getElementById(`qr-${ip}`);
          if (qrEl && window.QRCode) {
            new QRCode(qrEl, { text: url, width: 160, height: 160, colorDark:'#1a56db', colorLight:'#fff' });
          } else if (qrEl) {
            qrEl.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(url)}" width="160" height="160" alt="QR">`;
          }
        });
      } catch {
        el.innerHTML = `<div class="alert alert-danger">❌ الخادم غير متصل — شغّل التطبيق من start-desktop.bat</div>`;
      }
    }, 200);

    return `
    <div class="page active" id="page-network-share">
      <div class="page-header"><h2>🌐 مشاركة الوصول عبر الشبكة</h2></div>
      <div class="container" style="max-width:720px;margin:0 auto;padding:16px">

        <!-- كيف يعمل -->
        <div class="card mb-3">
          <div class="card-body">
            <h5 style="color:#1a56db;margin-bottom:16px">📡 كيف يصل المدرسون وأولياء الأمور؟</h5>
            <div style="display:grid;gap:12px">
              <div style="display:flex;gap:12px;align-items:flex-start">
                <span style="font-size:24px">1️⃣</span>
                <div><b>جهاز المدرسة (هذا الجهاز)</b> يبقى مشغّلاً طوال اليوم مع التطبيق</div>
              </div>
              <div style="display:flex;gap:12px;align-items:flex-start">
                <span style="font-size:24px">2️⃣</span>
                <div><b>أنت (المدير)</b> تنشئ حسابات المدرسين وأولياء الأمور من صفحة المدرسون / أولياء الأمور</div>
              </div>
              <div style="display:flex;gap:12px;align-items:flex-start">
                <span style="font-size:24px">3️⃣</span>
                <div><b>المدرس / ولي الأمر</b> يفتح المتصفح (Chrome/Edge) على جهازه ويكتب الرابط أدناه</div>
              </div>
              <div style="display:flex;gap:12px;align-items:flex-start">
                <span style="font-size:24px">4️⃣</span>
                <div><b>يدخل</b> بالبريد الإلكتروني وكلمة المرور التي أعطيته إياها — يرى بياناته فقط</div>
              </div>
            </div>
          </div>
        </div>

        <!-- عنوان الشبكة -->
        <div class="card mb-3">
          <div class="card-body">
            <h5 style="margin-bottom:16px">📍 رابط الدخول من الشبكة</h5>
            <div id="network-ip-section">${ipHtml}</div>
            <div class="alert alert-info mt-3" style="font-size:13px">
              💡 <b>تأكد</b> أن جهاز المدير والمدرسين/أولياء الأمور على نفس شبكة WiFi أو الشبكة المحلية للمدرسة
            </div>
          </div>
        </div>

        <!-- إدارة الحسابات -->
        <div class="card mb-3">
          <div class="card-body">
            <h5 style="margin-bottom:16px">👥 إنشاء حسابات المستخدمين</h5>
            <div style="display:grid;gap:10px">
              <div style="padding:12px;background:#f0f9ff;border-radius:8px;border:1px solid #bae6fd">
                <b style="color:#0369a1">👨‍🏫 إضافة مدرس:</b>
                اذهب إلى <b>المدرسون</b> ← أضف مدرساً ← اختر المادة والشعبة — يدخل بالبريد وكلمة المرور التي تحددها
              </div>
              <div style="padding:12px;background:#f0fdf4;border-radius:8px;border:1px solid #bbf7d0">
                <b style="color:#15803d">👨‍👩‍👦 إضافة ولي أمر:</b>
                اذهب إلى <b>أولياء الأمور</b> ← أضف ولي أمر ← اربطه بالطالب — يرى درجات وحضور ابنه فقط
              </div>
              <div style="padding:12px;background:#fefce8;border-radius:8px;border:1px solid #fde68a">
                <b style="color:#92400e">🔒 الخصوصية:</b>
                كل مدرسة عندها قاعدة بيانات مستقلة — بيانات مدرستك لا تخرج لأي مدرسة أخرى
              </div>
            </div>
            <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
              <button class="btn btn-primary" onclick="App.navigate('teachers')">👨‍🏫 إدارة المدرسين</button>
              <button class="btn btn-success" onclick="App.navigate('parents')">👨‍👩‍👦 إدارة أولياء الأمور</button>
            </div>
          </div>
        </div>

        <!-- مزامنة السحابة -->
        <div class="card">
          <div class="card-body">
            <h5 style="margin-bottom:12px">☁️ مزامنة مع السيرفر السحابي</h5>
            <p style="font-size:13px;color:#64748b;margin-bottom:16px">
              اسحب الدرجات والحضور التي أدخلها المدرسون من هواتفهم إلى هذا الجهاز.
            </p>

            <div style="display:grid;gap:10px;margin-bottom:16px">
              <div class="setup-field">
                <label>بريد حساب السحابة (admin)</label>
                <input id="cloudSyncEmail" class="form-control" type="email"
                  placeholder="admin@farabi.iq"
                  value="${esc(localStorage.getItem('cloud_sync_email')||'')}">
              </div>
              <div class="setup-field">
                <label>كلمة المرور</label>
                <input id="cloudSyncPass" class="form-control" type="password" placeholder="••••••••">
              </div>
            </div>

            <div id="syncStatusBox" style="margin-bottom:12px;display:none"></div>

            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button class="btn btn-primary" onclick="Admin.runCloudSync()">
                🔄 مزامنة الآن
              </button>
              <button class="btn btn-outline" onclick="Admin.checkSyncStatus()" id="syncStatusBtn">
                📊 حالة المزامنة
              </button>
            </div>
            <div style="margin-top:12px;font-size:12px;color:#94a3b8">
              💡 يمكنك جدولة المزامنة تلقائياً كل 5 دقائق من خلال تشغيل التطبيق باستمرار
            </div>
          </div>
        </div>

      </div>
    </div>`;
  }

  /* ====================================================
     ADVANCED SETTINGS PAGE - الإعدادات المتقدمة
     ==================================================== */
  function renderAdvancedSettings() {
    const fbConfig = JSON.parse(localStorage.getItem("sms_firebase_config") || "null");
    const isPWA    = window.matchMedia("(display-mode: standalone)").matches;
    const swActive = "serviceWorker" in navigator;

    const SECURITY_RULES = `{
  "rules": {
    "school_system": {
      ".read":  "auth != null",
      "settings": {
        ".write": "auth != null && root.child('school_system/users').child(auth.uid).child('role').val() == 'admin'"
      },
      "users": {
        "$uid": {
          ".write": "auth != null && (auth.uid == $uid || root.child('school_system/users').child(auth.uid).child('role').val() == 'admin')"
        }
      },
      "students": {
        ".write": "auth != null && root.child('school_system/users').child(auth.uid).child('role').val() == 'admin'"
      },
      "grades": {
        ".write": "auth != null && (root.child('school_system/users').child(auth.uid).child('role').val() == 'admin' || root.child('school_system/users').child(auth.uid).child('role').val() == 'teacher')"
      },
      "attendance": {
        ".write": "auth != null && (root.child('school_system/users').child(auth.uid).child('role').val() == 'admin' || root.child('school_system/users').child(auth.uid).child('role').val() == 'teacher')"
      },
      "notifications": {
        "$uid": {
          ".read":  "auth != null && auth.uid == $uid",
          ".write": "auth != null && root.child('school_system/users').child(auth.uid).child('role').val() == 'admin'"
        }
      }
    }
  }
}`;

    return `
    <div class="page active" id="page-advanced-settings">
      <div class="page-header"><h2>⚙️ الإعدادات المتقدمة</h2></div>

      <!-- حالة PWA -->
      <div class="card mb-4">
        <div class="card-header"><h3>📱 حالة التطبيق (PWA)</h3></div>
        <div class="card-body" style="padding:20px">
          <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
            <div class="stat-card ${isPWA?'green':'orange'}">
              <div class="stat-icon">${isPWA?"✅":"📲"}</div>
              <div class="stat-value" style="font-size:14px">${isPWA?"مثبّت":"غير مثبّت"}</div>
              <div class="stat-label">وضع التطبيق</div>
            </div>
            <div class="stat-card ${swActive?'green':'red'}">
              <div class="stat-icon">${swActive?"⚡":"❌"}</div>
              <div class="stat-value" style="font-size:14px">${swActive?"مفعّل":"غير مدعوم"}</div>
              <div class="stat-label">Service Worker</div>
            </div>
            <div class="stat-card blue">
              <div class="stat-icon">🔄</div>
              <div class="stat-value" style="font-size:14px">LocalStorage</div>
              <div class="stat-label">التخزين المحلي</div>
            </div>
          </div>
          ${!isPWA ? `
          <div style="margin-top:16px;background:var(--brand-50);border-radius:8px;padding:14px 16px">
            <div class="fw-700 mb-2" style="color:var(--primary)">📲 كيفية تثبيت التطبيق على الهاتف</div>
            <div class="text-sm" style="line-height:2;color:var(--gray-600)">
              <b>Android (Chrome):</b> افتح المتصفح → اضغط ⋮ → "إضافة إلى الشاشة الرئيسية"<br>
              <b>iPhone (Safari):</b> افتح Safari → اضغط 🔗 → "إضافة إلى الشاشة الرئيسية"
            </div>
          </div>` : ""}
          <div class="flex gap-8 mt-12">
            <button class="btn-secondary btn-sm" onclick="AdminUI.clearPWACache()">🗑 مسح كاش التطبيق</button>
          </div>
        </div>
      </div>

      <!-- إعدادات Firebase -->
      <div class="card mb-4">
        <div class="card-header">
          <h3>🔥 إعدادات Firebase</h3>
          <span class="chip ${fbConfig?'green':'orange'}">${fbConfig?"✅ مُعدّ":"⚠ غير مُعدّ"}</span>
        </div>
        <div class="card-body" style="padding:20px">
          <p class="text-sm text-muted mb-12">
            Firebase يُتيح مزامنة البيانات بين الأجهزة. للتفعيل أنشئ مشروعاً مجانياً على
            <a href="https://console.firebase.google.com" target="_blank" style="color:var(--primary)">console.firebase.google.com</a>
            ثم الصق إعداداته أدناه.
          </p>
          <div class="form-group">
            <label>إعدادات Firebase (JSON) - الصق محتوى firebaseConfig هنا</label>
            <textarea id="fbConfigInput" rows="8" style="font-family:monospace;font-size:12px;direction:ltr"
              placeholder='{\n  "apiKey": "...",\n  "authDomain": "...",\n  "databaseURL": "https://...-rtdb.firebaseio.com",\n  "projectId": "...",\n  "storageBucket": "...",\n  "messagingSenderId": "...",\n  "appId": "..."\n}'>${fbConfig ? JSON.stringify(fbConfig, null, 2) : ""}</textarea>
          </div>
          <div class="flex gap-8">
            <button class="btn-primary btn-sm" onclick="AdminUI.saveFirebaseConfig()">💾 حفظ وتفعيل</button>
            ${fbConfig ? `<button class="btn-danger btn-sm" onclick="AdminUI.clearFirebaseConfig()">🗑 إزالة Firebase</button>` : ""}
          </div>
        </div>
      </div>

      <!-- إعدادات المدرسة -->
      <div class="card mb-4">
        <div class="card-header"><h3>🏫 إعدادات المدرسة</h3></div>
        <div class="card-body" style="padding:20px">
          <p class="text-sm text-muted mb-12">تعديل المعلومات الأساسية للمدرسة التي أدخلتها عند الإعداد الأول.</p>
          <div class="flex gap-8">
            <button class="btn-primary btn-sm" onclick="AdminUI.showSchoolSettingsModal()">✏️ تعديل إعدادات المدرسة</button>
            <button class="btn-danger btn-sm" onclick="AdminUI.confirmResetSetup()">🔄 إعادة معالج الإعداد</button>
          </div>
        </div>
      </div>

      <!-- Firebase Security Rules -->
      <div class="card mb-4">
        <div class="card-header"><h3>🔐 قواعد أمان Firebase (Security Rules)</h3></div>
        <div class="card-body" style="padding:20px">
          <p class="text-sm text-muted mb-12">
            انسخ هذه القواعد والصقها في Firebase Console ← Realtime Database ← Rules
            لحماية بياناتك من الوصول غير المصرح به.
          </p>
          <div class="form-group">
            <textarea rows="20" style="font-family:monospace;font-size:12px;direction:ltr;background:var(--gray-50)"
              readonly id="securityRulesText">${SECURITY_RULES}</textarea>
          </div>
          <button class="btn-secondary btn-sm" onclick="AdminUI.copySecurityRules()">📋 نسخ القواعد</button>
        </div>
      </div>

    </div>`;
  }

  function saveFirebaseConfig() {
    const raw = document.getElementById("fbConfigInput")?.value.trim();
    if (!raw) { showToast("أدخل إعدادات Firebase", "error"); return; }
    let config;
    try {
      // دعم نسخ الكود المباشر من Firebase Console
      const cleaned = raw
        .replace(/const\s+firebaseConfig\s*=\s*/g, "")
        .replace(/;?\s*$/, "")
        .replace(/(['"])?([a-zA-Z_][a-zA-Z0-9_]*)(['"])?:/g, '"$2":')
        .replace(/'/g, '"');
      config = JSON.parse(cleaned);
    } catch(e) {
      showToast("خطأ في صيغة JSON - تحقق من الإعدادات", "error");
      return;
    }
    if (!config.apiKey || !config.databaseURL) {
      showToast("الإعدادات ناقصة - يلزم apiKey و databaseURL على الأقل", "error");
      return;
    }
    localStorage.setItem("sms_firebase_config", JSON.stringify(config));
    showToast("تم حفظ إعدادات Firebase - ستُطبّق عند إعادة التحميل", "success");
    setTimeout(() => location.reload(), 1500);
  }

  function clearFirebaseConfig() {
    confirmAction("إزالة إعدادات Firebase؟ سيعمل النظام بدون تزامن.", () => {
      localStorage.removeItem("sms_firebase_config");
      showToast("تم إزالة Firebase - ستُطبّق عند إعادة التحميل", "info");
      setTimeout(() => location.reload(), 1500);
    });
  }

  async function clearPWACache() {
    if (!("caches" in window)) { showToast("المتصفح لا يدعم هذه الميزة", "warning"); return; }
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
    showToast("تم مسح كاش التطبيق - ستُحمَّل أحدث نسخة", "success");
  }

  function showSchoolSettingsModal() {
    const s = DB.getSettings();
    const GOVS = ["بغداد","البصرة","نينوى","أربيل","النجف","كربلاء","كركوك","الأنبار",
      "ديالى","واسط","صلاح الدين","ذي قار","القادسية","بابل","ميسان","المثنى","السليمانية","دهوك","حلبجة"];
    openModal("✏️ تعديل إعدادات المدرسة", `
      <div class="form-group">
        <label>اسم المدرسة</label>
        <input id="ssetName" class="form-control" value="${esc(s.schoolName||"")}" placeholder="اسم المدرسة">
      </div>
      <div class="form-group">
        <label>نوع المدرسة</label>
        <select id="ssetType" class="form-control">
          ${["متوسطة","إعدادية","متوسطة وإعدادية"].map(t=>`<option value="${t}" ${s.schoolType===t?"selected":""}>${t}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>المحافظة</label>
        <select id="ssetGov" class="form-control">
          <option value="">اختر...</option>
          ${GOVS.map(g=>`<option value="${g}" ${s.governorate===g?"selected":""}>${g}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>اسم المدير</label>
        <input id="ssetPrincipal" class="form-control" value="${esc(s.principalName||"")}" placeholder="اسم المدير">
      </div>
      <div class="form-group">
        <label>السنة الدراسية</label>
        <input id="ssetYear" class="form-control" value="${s.currentYear||getCurrentYear()}">
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: "AdminUI._saveSchoolSettings()" },
      { label: "إغلاق", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function _saveSchoolSettings() {
    const s = DB.getSettings();
    await DB.saveSettings({
      ...s,
      schoolName:    document.getElementById("ssetName")?.value.trim() || s.schoolName,
      schoolType:    document.getElementById("ssetType")?.value || s.schoolType,
      governorate:   document.getElementById("ssetGov")?.value || s.governorate,
      principalName: document.getElementById("ssetPrincipal")?.value.trim() || s.principalName,
      currentYear:   document.getElementById("ssetYear")?.value.trim() || s.currentYear,
    });
    App.updateHeaderInfo();
    closeModalForce();
    showToast("تم حفظ إعدادات المدرسة", "success");
  }

  function confirmResetSetup() {
    confirmAction("سيتم مسح إعداد المدرسة وإعادة تشغيل معالج الإعداد الأول. البيانات الموجودة لن تُحذف.", () => {
      localStorage.removeItem("sms_setup_done");
      location.reload();
    });
  }

  function copySecurityRules() {
    const text = document.getElementById("securityRulesText")?.value;
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      showToast("تم نسخ القواعد - الصقها في Firebase Console", "success");
    }).catch(() => {
      showToast("اضغط Ctrl+A ثم Ctrl+C لنسخ القواعد", "info");
    });
  }

  /* ====================================================
     VALIDATION HELPERS
     ==================================================== */

  function _showFieldError(fieldId, msg) {
    const el = document.getElementById(fieldId);
    if (!el) return;
    el.classList.add("input-error");
    const existingSpan = document.getElementById(fieldId + "_err");
    if (existingSpan) { existingSpan.textContent = msg; return; }
    const span = document.createElement("span");
    span.id        = fieldId + "_err";
    span.className = "field-error";
    span.textContent = msg;
    el.parentNode.insertBefore(span, el.nextSibling);
  }

  function _clearFieldErrors() {
    document.querySelectorAll(".input-error").forEach(el => el.classList.remove("input-error"));
    document.querySelectorAll(".field-error").forEach(el => el.remove());
  }

  function _isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /* ====================================================
     MODALS
     ==================================================== */

  // --- إعدادات المدرسة ---
  function showSettingsModal() {
    const s = DB.getSettings();
    openModal("⚙️ إعدادات المدرسة", `
      <div class="form-group"><label>اسم المدرسة</label>
        <input type="text" id="setSchoolName" value="${esc(s.schoolName || "")}"></div>
      <div class="form-group"><label>السنة الدراسية</label>
        <input type="text" id="setYear" value="${s.currentYear || getCurrentYear()}"></div>
      <div class="form-group"><label>الشعار (إيموجي أو رابط صورة)</label>
        <input type="text" id="setLogo" value="${s.logo || "🏫"}"></div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: "AdminUI.saveSettings()" },
      { label: "إلغاء",  cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function saveSettings() {
    const data = {
      schoolName:  document.getElementById("setSchoolName").value.trim(),
      currentYear: document.getElementById("setYear").value.trim(),
      logo:        document.getElementById("setLogo").value.trim(),
    };
    if (!data.schoolName) return showToast("أدخل اسم المدرسة", "error");
    await DB.saveSettings(data);
    closeModalForce();
    showToast("تم حفظ الإعدادات", "success");
    App.updateHeaderInfo();
  }

  // --- صف ---
  function showClassModal(classId = null) {
    const cls = classId ? DB.getClass(classId) : null;
    openModal(cls ? "تعديل صف" : "إضافة صف جديد", `
      <div class="form-group"><label>اسم الصف (مثل: الأول متوسط)</label>
        <input type="text" id="clsName" value="${esc(cls?.name || "")}"></div>
      <div class="form-group"><label>المرحلة</label>
        <select id="clsLevel">
          ${SCHOOL_LEVELS.map(l => `<option ${cls?.level===l?"selected":""}>${l}</option>`).join("")}
        </select>
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveClass('${classId || ""}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function saveClass(classId) {
    _clearFieldErrors();
    const name  = document.getElementById("clsName").value.trim();
    const level = document.getElementById("clsLevel").value;
    let hasErr = false;
    if (!name || name.length < 2) { _showFieldError("clsName", "أدخل اسم الصف (حرفان على الأقل)"); hasErr = true; }
    // فحص تكرار اسم الصف
    if (name) {
      const dup = Object.entries(DB.getClasses()).find(([cid, c]) => c.name.trim() === name && cid !== classId);
      if (dup) { _showFieldError("clsName", "يوجد صف بنفس الاسم مسبقاً"); hasErr = true; }
    }
    if (hasErr) return;
    const id = classId || genId("cls");
    await DB.saveClass(id, { name, level });
    closeModalForce();
    showToast(classId ? "تم تعديل الصف" : "تم إضافة الصف", "success");
    App.navigate("sections-view");
  }

  async function deleteClass(classId) {
    const cls  = DB.getClass(classId);
    const secs = Object.keys(cls?.sections || {});
    const msg  = secs.length
      ? `حذف "${cls?.name}"؟ سيتم حذف ${secs.length} شعبة وجميع طلابها`
      : `حذف "${cls?.name}"؟`;
    confirmAction(msg, async () => {
      // حذف طلاب الشعب أولاً
      const students = DB.getStudents();
      for (const [sid, s] of Object.entries(students)) {
        if (s.classId === classId) await DB.deleteStudent(sid);
      }
      await DB.deleteClass(classId);
      showToast("تم حذف الصف", "success");
      App.navigate("sections-view");
    });
  }

  // --- شعبة ---
  function showSectionModal(classId, sectionId = null) {
    const sec = sectionId ? DB.getSection(classId, sectionId) : null;
    const teachers = Object.entries(DB.getUsers()).filter(([,u]) => u.role === ROLES.TEACHER);
    openModal(sec ? "تعديل شعبة" : "إضافة شعبة", `
      <div class="form-group"><label>اسم الشعبة (مثل: أ)</label>
        <input type="text" id="secName" value="${esc(sec?.name || "")}"></div>
      <div class="form-group"><label>المدرس المسؤول</label>
        <select id="secTeacher">
          <option value="">-- اختر مدرسًا --</option>
          ${teachers.map(([uid,u]) => `<option value="${uid}" ${sec?.teacherId===uid?"selected":""}>${esc(u.name)}</option>`).join("")}
        </select>
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveSection('${classId}','${sectionId||""}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function saveSection(classId, sectionId) {
    _clearFieldErrors();
    const name      = document.getElementById("secName").value.trim();
    const teacherId = document.getElementById("secTeacher").value;
    if (!name) { _showFieldError("secName", "أدخل اسم الشعبة"); return; }
    // فحص تكرار اسم الشعبة في نفس الصف
    const existingSecs = DB.getSections(classId);
    const dup = Object.entries(existingSecs).find(([sid, s]) => s.name.trim() === name && sid !== sectionId);
    if (dup) { _showFieldError("secName", "يوجد شعبة بنفس الاسم في هذا الصف"); return; }
    const id = sectionId || genId("sec");
    await DB.saveSection(classId, id, { name, teacherId });
    // ربط المدرس بالشعبة
    if (teacherId) {
      const teacher = DB.getUser(teacherId) || {};
      const sids = teacher.sectionIds || [];
      if (!sids.includes(id)) await DB.saveUser(teacherId, { sectionIds: [...sids, id] });
    }
    closeModalForce();
    showToast(sectionId ? "تم تعديل الشعبة" : "تم إضافة الشعبة", "success");
    App.navigate("sections-view");
  }

  async function deleteSection(classId, sectionId) {
    confirmAction("حذف هذه الشعبة؟", async () => {
      await DB.deleteSection(classId, sectionId);
      showToast("تم حذف الشعبة", "success");
      App.navigate("sections-view");
    });
  }

  // --- مادة ---
  function showSubjectModal(subjectId = null) {
    const s = subjectId ? DB.getSubject(subjectId) : null;
    const teachers = Object.entries(DB.getUsers()).filter(([,u]) => u.role === ROLES.TEACHER);
    openModal(s ? "تعديل مادة" : "إضافة مادة", `
      <div class="form-group"><label>اسم المادة</label>
        <input type="text" id="subName" value="${esc(s?.name || "")}"></div>
      <div class="form-group"><label>المدرس</label>
        <select id="subTeacher">
          <option value="">-- اختر --</option>
          ${teachers.map(([uid,u]) => `<option value="${uid}" ${s?.teacherId===uid?"selected":""}>${esc(u.name)}</option>`).join("")}
        </select>
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveSubject('${subjectId||""}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function saveSubject(subjectId) {
    _clearFieldErrors();
    const name      = document.getElementById("subName").value.trim();
    const teacherId = document.getElementById("subTeacher").value;
    if (!name) { _showFieldError("subName", "أدخل اسم المادة"); return; }
    // فحص تكرار اسم المادة
    const dup = Object.entries(DB.getSubjects()).find(([sid, s]) => s.name.trim() === name && sid !== subjectId);
    if (dup) { _showFieldError("subName", "توجد مادة بنفس الاسم مسبقاً"); return; }
    const id = subjectId || genId("sub");
    await DB.saveSubject(id, { name, teacherId });
    // ربط المدرس - نضيف المادة لمصفوفة subjectIds بدلاً من الكتابة فوق subjectId القديم
    if (teacherId) {
      const t = DB.getUser(teacherId) || {};
      const ids = t.subjectIds?.length ? t.subjectIds : (t.subjectId ? [t.subjectId] : []);
      if (!ids.includes(id)) await DB.saveUser(teacherId, { subjectIds: [...ids, id] });
    }
    closeModalForce();
    showToast(subjectId ? "تم التعديل" : "تم إضافة المادة", "success");
    App.navigate("subjects");
  }

  async function deleteSubject(subjectId) {
    confirmAction("حذف هذه المادة؟", async () => {
      await DB.deleteSubject(subjectId);
      showToast("تم الحذف", "success");
      App.navigate("subjects");
    });
  }

  // --- طالب ---
  function showStudentModal(studentId = null) {
    const s = studentId ? DB.getStudent(studentId) : null;
    const classes  = DB.getClasses();
    const parents  = Object.entries(DB.getUsers()).filter(([,u]) => u.role === ROLES.PARENT);
    openModal(s ? "تعديل بيانات طالب" : "إضافة طالب جديد", `
      <div class="form-group"><label>الاسم الكامل</label>
        <input type="text" id="stuName" value="${esc(s?.name||"")}"></div>
      <div class="form-row">
        <div class="form-group"><label>الجنس</label>
          <select id="stuGender">
            <option ${s?.gender==="ذكر"?"selected":""}>ذكر</option>
            <option ${s?.gender==="أنثى"?"selected":""}>أنثى</option>
          </select>
        </div>
        <div class="form-group"><label>تاريخ الميلاد</label>
          <input type="date" id="stuBirth" value="${s?.birthDate||""}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>الصف</label>
          <select id="stuClass" onchange="AdminUI.loadStuSections()">
            <option value="">-- اختر --</option>
            ${Object.entries(classes).map(([cid,c]) => `<option value="${cid}" ${s?.classId===cid?"selected":""}>${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group"><label>الشعبة</label>
          <select id="stuSection">
            <option value="">-- اختر --</option>
            ${s?.classId ? Object.entries(DB.getSections(s.classId)).map(([sid,sec]) =>
              `<option value="${sid}" ${s?.sectionId===sid?"selected":""}>${esc(sec.name)}</option>`).join("") : ""}
          </select>
        </div>
      </div>
      <div class="form-group"><label>ولي الأمر</label>
        <select id="stuParent">
          <option value="">-- اختر --</option>
          ${parents.map(([uid,u]) => `<option value="${uid}" ${s?.parentUID===uid?"selected":""}>${esc(u.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group"><label>تاريخ التسجيل</label>
        <input type="date" id="stuEnroll" value="${s?.enrollDate||todayStr()}">
      </div>
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveStudent('${studentId||""}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  function loadStuSections() {
    const classId = document.getElementById("stuClass")?.value;
    const secSel  = document.getElementById("stuSection");
    if (!secSel) return;
    secSel.innerHTML = `<option value="">-- اختر --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s]) =>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
  }

  async function saveStudent(studentId) {
    _clearFieldErrors();
    const name      = document.getElementById("stuName").value.trim();
    const gender    = document.getElementById("stuGender").value;
    const birthDate = document.getElementById("stuBirth").value;
    const classId   = document.getElementById("stuClass").value;
    const sectionId = document.getElementById("stuSection").value;
    const parentUID = document.getElementById("stuParent").value;
    const enrollDate= document.getElementById("stuEnroll").value;

    let hasErr = false;

    // التحقق من الاسم
    if (!name || name.length < 3) {
      _showFieldError("stuName", "الاسم يجب أن يكون 3 أحرف على الأقل");
      hasErr = true;
    } else {
      // فحص تكرار الاسم في نفس الشعبة
      if (sectionId) {
        const dup = DB.getStudentsBySection(sectionId).find(s => s.name.trim() === name && s.id !== studentId);
        if (dup) { _showFieldError("stuName", "يوجد طالب بنفس الاسم في هذه الشعبة"); hasErr = true; }
      }
    }

    // التحقق من الصف والشعبة
    if (!classId)   { _showFieldError("stuClass",   "يرجى اختيار الصف");   hasErr = true; }
    if (!sectionId) { _showFieldError("stuSection", "يرجى اختيار الشعبة"); hasErr = true; }

    // التحقق من تاريخ الميلاد
    if (birthDate) {
      const yr = new Date(birthDate).getFullYear();
      if (yr < 1990 || yr > 2015) {
        _showFieldError("stuBirth", "تاريخ الميلاد غير منطقي (1990–2015)");
        hasErr = true;
      }
    }

    if (hasErr) return;

    const id = studentId || genId("stu");
    await DB.saveStudent(id, { name, gender, birthDate, classId, sectionId, parentUID, enrollDate });
    if (parentUID) await DB.saveUser(parentUID, { studentId: id });
    closeModalForce();
    showToast(studentId ? "تم تعديل بيانات الطالب" : "تم إضافة الطالب", "success");
    App.navigate("students");
  }

  async function deleteStudent(id) {
    confirmAction("حذف هذا الطالب؟", async () => {
      await DB.deleteStudent(id);
      showToast("تم حذف الطالب", "success");
      App.navigate("students");
    });
  }

  async function deleteSectionStudent(id, classId, sectionId) {
    confirmAction("حذف هذا الطالب من الشعبة؟", async () => {
      await DB.deleteStudent(id);
      showToast("تم حذف الطالب", "success");
      _svShowStudents(classId, sectionId);
    });
  }

  function viewStudentReport(studentId) {
    Reports.showStudentReport(studentId);
  }

  // --- مستخدم (مدرس / ولي أمر) ---
  function showUserModal(role, uid = null) {
    const u = uid ? DB.getUser(uid) : null;
    const isTeacher = role === ROLES.TEACHER;
    const subjects  = DB.getSubjects();
    const allSections = DB.getAllSections();

    openModal(u ? `تعديل ${ROLE_LABELS[role]}` : `إضافة ${ROLE_LABELS[role]}`, `
      <div class="form-group"><label>الاسم</label>
        <input type="text" id="uName" value="${esc(u?.name||"")}"></div>
      <div class="form-row">
        <div class="form-group"><label>البريد الإلكتروني</label>
          <input type="email" id="uEmail" value="${esc(u?.email||"")}" ${uid?"readonly":""}></div>
        <div class="form-group"><label>رقم الهاتف</label>
          <input type="tel" id="uPhone" value="${esc(u?.phone||"")}"></div>
      </div>
      ${!uid ? `<div class="form-group"><label>كلمة المرور</label>
        <input type="password" id="uPass" placeholder="6 أحرف على الأقل"></div>` : ""}
      ${isTeacher ? `
        <div class="form-group"><label>المواد المختصة</label>
          <div style="max-height:120px;overflow-y:auto;border:1px solid #e5e7eb;border-radius:6px;padding:8px">
            ${Object.entries(subjects).map(([id,s]) => {
              const existIds = u?.subjectIds?.length ? u.subjectIds : (u?.subjectId ? [u.subjectId] : []);
              return `<label style="display:flex;gap:6px;align-items:center;padding:4px 0">
                <input type="checkbox" class="uSubjectChk" value="${id}" ${existIds.includes(id)?"checked":""}> ${esc(s.name)}
              </label>`;
            }).join("")}
          </div>
        </div>
        <div class="form-group"><label>الشعب المخصصة</label>
          <div style="max-height:140px;overflow-y:auto;border:1px solid #e5e7eb;border-radius:6px;padding:8px">
            ${allSections.map(sec => `
              <label style="display:flex;gap:6px;align-items:center;padding:4px 0">
                <input type="checkbox" value="${sec.sectionId}" ${(u?.sectionIds||[]).includes(sec.sectionId)?"checked":""}>
                ${esc(sec.className)} - ${esc(sec.sectionName)}
              </label>`).join("")}
          </div>
        </div>` : ""}
      ${role === ROLES.PARENT ? `
        <div class="form-group"><label>الطالب</label>
          <select id="uStudent">
            <option value="">-- اختر --</option>
            ${Object.entries(DB.getStudents()).map(([sid,s]) =>
              `<option value="${sid}" ${u?.studentId===sid?"selected":""}>${esc(s.name)}</option>`).join("")}
          </select>
        </div>` : ""}
    `, [
      { label: "💾 حفظ", cls: "btn-primary", action: `AdminUI.saveUser('${role}','${uid||""}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  async function saveUser(role, uid) {
    _clearFieldErrors();
    const name  = document.getElementById("uName").value.trim();
    const email = document.getElementById("uEmail").value.trim();
    const phone = document.getElementById("uPhone")?.value.trim() || "";

    let hasErr = false;
    if (!name || name.length < 2) { _showFieldError("uName", "الاسم يجب أن يكون حرفين على الأقل"); hasErr = true; }
    if (!email) { _showFieldError("uEmail", "يرجى إدخال البريد الإلكتروني"); hasErr = true; }
    else if (!_isValidEmail(email)) { _showFieldError("uEmail", "صيغة البريد الإلكتروني غير صحيحة"); hasErr = true; }
    else if (!uid) {
      // فحص تكرار البريد عند إضافة مستخدم جديد
      const dup = Object.values(DB.getUsers()).find(u => u.email === email);
      if (dup) { _showFieldError("uEmail", "هذا البريد الإلكتروني مستخدم مسبقاً"); hasErr = true; }
    }
    if (hasErr) return;

    let targetUid = uid;
    if (!uid) {
      const pass = document.getElementById("uPass")?.value || "";
      if (pass.length < 6) { _showFieldError("uPass", "كلمة المرور 6 أحرف على الأقل"); return; }
      const res = await Auth.createUser(email, pass, { name, role, phone });
      if (!res.ok) return showToast(res.error, "error");
      targetUid = res.uid;
    }

    const profile = { name, email, role, phone };
    if (role === ROLES.TEACHER) {
      profile.subjectIds = Array.from(document.querySelectorAll(".uSubjectChk:checked")).map(c => c.value);
      profile.sectionIds = Array.from(document.querySelectorAll("input[type=checkbox]:not(.uSubjectChk)")).filter(c => c.checked).map(c => c.value);
    }
    if (role === ROLES.PARENT) {
      profile.studentId = document.getElementById("uStudent")?.value || null;
    }
    await DB.saveUser(targetUid, profile);
    closeModalForce();
    showToast(uid ? "تم التعديل" : "تم إضافة الحساب", "success");
    App.navigate(role === ROLES.TEACHER ? "teachers" : "parents");
  }

  async function deleteUserAccount(uid) {
    confirmAction("حذف هذا الحساب؟ لن يتمكن من تسجيل الدخول", async () => {
      await DB.deleteUser(uid);
      showToast("تم حذف الحساب", "success");
      App.navigate("dashboard");
    });
  }

  // --- إشعار ---
  function sendNotifModal(uid) {
    const u = DB.getUser(uid);
    openModal(`إرسال إشعار لـ ${esc(u?.name||"")}`, `
      <div class="form-group"><label>نص الرسالة</label>
        <textarea id="notifMsg" rows="3" placeholder="اكتب الرسالة هنا..."></textarea>
      </div>
    `, [
      { label: "📨 إرسال", cls: "btn-primary", action: `AdminUI.sendNotif('${uid}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function sendNotif(uid) {
    const msg = document.getElementById("notifMsg")?.value.trim();
    if (!msg) return showToast("أدخل نص الرسالة", "error");
    await DB.sendNotif(uid, msg);
    closeModalForce();
    showToast("تم إرسال الإشعار", "success");
  }

  /* ====================================================
     ACADEMIC YEAR MANAGEMENT - إدارة السنة الدراسية
     ==================================================== */
  function renderYearManagement() {
    const set      = DB.getSettings();
    const curYear  = set.currentYear || getCurrentYear();
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const allSections = DB.getAllSections();
    const totalStudents = Object.keys(students).length;

    return `
    <div class="page active" id="page-year">
      <div class="page-header">
        <h2>📅 إدارة السنة الدراسية</h2>
      </div>

      <!-- السنة الحالية -->
      <div class="card mb-4">
        <div class="card-body" style="padding:20px">
          <div class="flex justify-between items-center">
            <div>
              <div class="text-muted text-sm mb-1">السنة الدراسية الحالية</div>
              <div style="font-size:28px;font-weight:900;color:var(--primary)">${curYear}</div>
              <div class="text-muted text-sm mt-1">${totalStudents} طالب مسجل</div>
            </div>
            <div class="flex gap-8">
              <button class="btn-secondary" onclick="AdminUI.showPromoteModal()">
                🔄 الترحيل السنوي
              </button>
              <button class="btn-primary" onclick="AdminUI.showNewYearModal()">
                🆕 بدء سنة جديدة
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- إحصائيات الترحيل -->
      <div class="card mb-4">
        <div class="card-header"><h3>الصفوف والشعب</h3></div>
        <div class="card-body" style="padding:16px">
          <div class="table-wrapper">
            <table>
              <thead>
                <tr><th>الصف</th><th>المرحلة</th><th>عدد الشعب</th><th>عدد الطلاب</th></tr>
              </thead>
              <tbody>
                ${Object.entries(classes).map(([cid, cls]) => {
                  const secs = Object.keys(cls.sections || {});
                  const count = secs.reduce((sum, sid) => sum + DB.getStudentsBySection(sid).length, 0);
                  return `<tr>
                    <td><strong>${esc(cls.name)}</strong></td>
                    <td><span class="chip ${cls.level==='متوسطة'?'blue':'purple'}">${cls.level}</span></td>
                    <td>${secs.length}</td>
                    <td>${count}</td>
                  </tr>`;
                }).join("") || `<tr><td colspan="4"><div class="empty-state"><p>لا يوجد صفوف</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- بطاقة تحذير -->
      <div style="background:var(--warning-light);border:1px solid var(--warning-mid);border-radius:10px;padding:16px 20px">
        <div class="fw-700" style="color:var(--warning)">⚠ ملاحظات مهمة</div>
        <ul class="text-sm mt-8" style="margin-right:20px;line-height:2;color:var(--gray-700)">
          <li>قبل بدء سنة جديدة، تأكد من تصدير نسخة احتياطية من صفحة التقارير</li>
          <li>الترحيل السنوي يُحدد لكل صف وجهته ويعالج أعلى صف أولاً لمنع الخلط</li>
          <li>الناجحون فقط يُرحَّلون · الراسبون يبقون في صفهم لإعادة السنة</li>
          <li>بدء سنة جديدة يُعيد ضبط السنة الدراسية فقط، البيانات تبقى محفوظة للسنة القديمة</li>
        </ul>
      </div>
    </div>`;
  }

  // حساب نتيجة طالب (ناجح / راسب) بناءً على معدله في جميع موادّه
  function _getStudentResult(studentId) {
    const year      = getCurrentYear();
    const subjects  = DB.getSubjects();
    const subIds    = Object.keys(subjects);
    if (!subIds.length) return { pass: true, avg: 0 };
    const stuGrades = DB.getStudentGrades(year, studentId);
    const totals    = subIds.map(sid => calcTotal(stuGrades[sid] || {}));
    const avg       = Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
    const failedAny = subIds.some(sid => !isPass(calcTotal(stuGrades[sid] || {})));
    return { pass: !failedAny && avg >= PASS_PERCENT, avg };
  }

  // ترتيب توبولوجي: الصف الذي يُستقبَل منه يُعالَج أولاً لتجنب الخلط
  function _topoSortClasses(mapping) {
    const visited = new Set();
    const order   = [];
    function visit(id) {
      if (visited.has(id)) return;
      visited.add(id);
      const dst = mapping[id];
      if (dst && dst !== "__graduate__" && mapping[dst]) visit(dst);
      order.push(id);
    }
    Object.keys(mapping).forEach(visit);
    return order; // الصف الأعلى (الذي سيُفرَغ أولاً) في البداية
  }

  function showPromoteModal() {
    const classes  = DB.getClasses();
    const classArr = Object.entries(classes)
      .map(([id, c]) => ({ id, ...c }))
      .sort((a, b) => a.name.localeCompare(b.name, "ar"));

    if (!classArr.length) { showToast("لا يوجد صفوف مضافة", "error"); return; }

    // إحصاء الناجحين والراسبين لكل صف
    const stats = classArr.map(cls => {
      const secIds   = Object.keys(cls.sections || {});
      const students = secIds.flatMap(sid => DB.getStudentsBySection(sid));
      const passed   = students.filter(s => _getStudentResult(s.id).pass).length;
      return { ...cls, total: students.length, passed, failed: students.length - passed };
    });

    openModal("🔄 الترحيل السنوي الشامل", `
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px;margin-bottom:16px;font-size:13px;color:#1e40af">
        <strong>كيف يعمل:</strong> حدد لكل صف وجهته. سيُرحَّل <strong>الناجحون فقط</strong>،
        والراسبون يبقون لإعادة السنة. يُعالَج أعلى صف أولاً تلقائياً لمنع الخلط.
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:#f8fafc">
            <th style="padding:8px 12px;border-bottom:2px solid #e2e8f0;text-align:right">الصف الحالي</th>
            <th style="padding:8px 12px;border-bottom:2px solid #e2e8f0;text-align:center">ناجح / راسب</th>
            <th style="padding:8px 12px;border-bottom:2px solid #e2e8f0;text-align:right">يُرحَّل إلى</th>
          </tr>
        </thead>
        <tbody>
          ${stats.map(cls => `
            <tr style="border-bottom:1px solid #f1f5f9">
              <td style="padding:10px 12px">
                <strong>${esc(cls.name)}</strong>
                <div style="font-size:11px;color:#64748b">${Object.keys(cls.sections||{}).length} شعبة · ${cls.total} طالب</div>
              </td>
              <td style="padding:10px 12px;text-align:center">
                <span style="color:#16a34a;font-weight:600">✅ ${cls.passed}</span>
                <span style="color:#94a3b8;margin:0 4px">/</span>
                <span style="color:#dc2626;font-weight:600">❌ ${cls.failed}</span>
              </td>
              <td style="padding:10px 12px">
                <select id="cascDst_${cls.id}" style="width:100%;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:12px">
                  <option value="">— لا ترحيل —</option>
                  <option value="__graduate__">🎓 تخرّج (حذف من النظام)</option>
                  ${classArr.filter(c => c.id !== cls.id).map(c =>
                    `<option value="${c.id}">${esc(c.name)}</option>`
                  ).join("")}
                </select>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
      <div style="margin-top:12px;font-size:12px;color:#64748b;background:#f8fafc;border-radius:6px;padding:8px 12px">
        💡 مثال: الثاني متوسط → الثالث متوسط، الأول متوسط → الثاني متوسط
      </div>
    `, [
      { label: "🔄 تنفيذ الترحيل", cls: "btn-primary",   action: "AdminUI.confirmPromote()" },
      { label: "إلغاء",            cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  function _showPromoteSrcCount() {} // kept for compatibility

  async function confirmPromote() {
    const classes  = DB.getClasses();
    const classArr = Object.entries(classes).map(([id, c]) => ({ id, ...c }));

    // جمع اختيارات المدير
    const mapping = {};
    for (const cls of classArr) {
      const val = document.getElementById(`cascDst_${cls.id}`)?.value;
      if (val) mapping[cls.id] = val;
    }

    if (!Object.keys(mapping).length) {
      showToast("لم تحدد أي صف للترحيل", "warning");
      return;
    }

    // ترتيب صحيح: الصف الأعلى (الذي سيُفرَغ) يُعالَج أولاً
    const processOrder = _topoSortClasses(mapping);

    let totalPromoted = 0;
    let totalFailed   = 0;
    let totalGrad     = 0;

    const year        = getCurrentYear();
    const subjects    = DB.getSubjects();
    const subjectList = Object.entries(subjects); // [[id, {name}], ...]
    const gradMap     = {};   // "classId:secId" → { className, sectionName, classLevel, students[] }

    for (const srcClassId of processOrder) {
      const dstClassId = mapping[srcClassId];
      if (!dstClassId) continue;

      const srcClass   = classes[srcClassId];
      const srcSections = Object.entries(srcClass?.sections || {});

      for (const [srcSecId, srcSec] of srcSections) {
        const students = DB.getStudentsBySection(srcSecId);
        for (const s of students) {
          const res = _getStudentResult(s.id);
          if (!res.pass) { totalFailed++; continue; }

          if (dstClassId === "__graduate__") {
            const key = `${srcClassId}:${srcSecId}`;
            if (!gradMap[key]) {
              gradMap[key] = {
                className:   srcClass.name,
                sectionName: srcSec.name,
                classLevel:  srcClass.level || "",
                students:    []
              };
            }
            const stuGrades = DB.getStudentGrades(year, s.id);
            const subjectGrades = {};
            subjectList.forEach(([subId, sub]) => {
              subjectGrades[sub.name] = calcTotal(stuGrades[subId] || {});
            });
            gradMap[key].students.push({
              id: s.id, name: s.name,
              gender: s.gender || "", birthDate: s.birthDate || "",
              subjectGrades,
              average: Number(res.avg),
              pass: res.pass
            });
            await DB.deleteStudent(s.id);
            totalGrad++;
            continue;
          }

          // إيجاد الشعبة المقابلة في الصف الهدف (نفس الاسم: أ، ب، ...)
          const dstClass    = classes[dstClassId];
          const dstSections = Object.entries(dstClass?.sections || {});
          const matched     = dstSections.find(([, sec]) => sec.name === srcSec.name);
          const dstSecId    = matched ? matched[0] : (dstSections[0]?.[0] || null);

          if (dstSecId) {
            await DB.saveStudent(s.id, { classId: dstClassId, sectionId: dstSecId });
            totalPromoted++;
          }
        }
      }
    }

    // حفظ الخريجين في الأرشيف
    if (Object.keys(gradMap).length) {
      DB.saveGraduatesYear(year, {
        year,
        date:     new Date().toISOString(),
        subjects: subjectList.map(([, s]) => s.name),
        sections: gradMap
      });
    }

    closeModalForce();
    let msg = `تم ترحيل ${totalPromoted} طالب ناجح`;
    if (totalFailed) msg += ` · بقي ${totalFailed} راسب لإعادة السنة`;
    if (totalGrad)   msg += ` · ${totalGrad} خريج تم أرشفته`;
    showToast(msg, "success");
    App.navigate(totalGrad > 0 ? "graduates" : "year");
  }

  function showNewYearModal() {
    const set = DB.getSettings();
    const cur = set.currentYear || getCurrentYear();
    // حساب السنة التالية تلقائياً
    const parts    = cur.split("-");
    let nextYear   = cur;
    if (parts.length === 2) {
      nextYear = `${Number(parts[0])+1}-${Number(parts[1])+1}`;
    }
    openModal("🆕 بدء سنة دراسية جديدة", `
      <div style="background:var(--warning-light);border:1px solid var(--warning-mid);border-radius:8px;padding:12px;margin-bottom:16px;font-size:13px">
        <strong>تحذير:</strong> يُنصح بتنزيل نسخة احتياطية قبل المتابعة.
      </div>
      <div class="form-group">
        <label>السنة الدراسية الجديدة</label>
        <input type="text" id="newYearInput" value="${nextYear}" placeholder="مثال: 2025-2026">
      </div>
      <div class="form-group">
        <label style="display:flex;gap:8px;align-items:center;cursor:pointer">
          <input type="checkbox" id="newYearResetAtt"> إعادة تعيين سجلات الحضور للسنة الجديدة
        </label>
      </div>
    `, [
      { label: "✅ بدء السنة الجديدة", cls: "btn-primary",   action: "AdminUI.confirmNewYear()" },
      { label: "إلغاء",               cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function confirmNewYear() {
    const newYear     = document.getElementById("newYearInput")?.value.trim();
    const resetAtt    = document.getElementById("newYearResetAtt")?.checked;
    if (!newYear) { showToast("أدخل السنة الدراسية", "error"); return; }

    const set = DB.getSettings();
    await DB.saveSettings({ ...set, currentYear: newYear });

    if (resetAtt) {
      // حذف سجلات الحضور للسنة القديمة من LocalStorage
      const attAll = DB.lsGet(LS_KEYS.ATTENDANCE) || {};
      delete attAll[set.currentYear];
      DB.lsSet(LS_KEYS.ATTENDANCE, attAll);
    }

    closeModalForce();
    showToast(`تم الانتقال إلى السنة الدراسية ${newYear}`, "success");
    setTimeout(() => location.reload(), 1200);
  }

  /* ====================================================
     BACKUP & RESTORE
     ==================================================== */

  function downloadBackup() {
    const backup = DB.exportBackup();
    const json   = JSON.stringify(backup, null, 2);
    const blob   = new Blob([json], { type: "application/json;charset=utf-8" });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement("a");
    const date   = new Date().toISOString().slice(0, 10);
    a.href     = url;
    a.download = `school_backup_${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تنزيل النسخة الاحتياطية", "success");
  }

  async function restoreBackup(input) {
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      showToast("الملف غير صالح - تأكد من أنه ملف JSON", "error");
      input.value = "";
      return;
    }
    confirmAction(
      `هل تريد استرداد النسخة الاحتياطية بتاريخ ${backup.date ? new Date(backup.date).toLocaleDateString("ar-IQ") : "غير معروف"}؟\nسيتم استبدال البيانات الحالية.`,
      async () => {
        try {
          const count = DB.importBackup(backup);
          showToast(`تم الاسترداد بنجاح - ${count} مجموعة بيانات`, "success");
          setTimeout(() => location.reload(), 1500);
        } catch (e) {
          showToast(e.message, "error");
        }
      }
    );
    input.value = "";
  }

  function initCharts() {
    const canvas = document.getElementById("statsChart");
    if (!canvas) return;
    const year = getCurrentYear();
    const grades = DB.getGrades(year);
    const students = DB.getStudents();
    let pass = 0, fail = 0;
    Object.entries(students).forEach(([sid]) => {
      const avg = calcAverage(grades[sid] || {});
      Number(avg) >= PASS_PERCENT ? pass++ : fail++;
    });
    new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: ["ناجح", "راسب"],
        datasets: [{ data: [pass, fail], backgroundColor: ["#16a34a", "#dc2626"] }]
      },
      options: { responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: "bottom" } } }
    });
  }

  /* ====================================================
     SECTIONS VIEW - صفحة الشعب (تنقل ثلاثي المستوى)
     ==================================================== */

  let _secImportData = [];
  let _svState = { classId: null, sectionId: null };
  let _profileStudentId = null; // الطالب المفتوح في صفحة الملف

  // ── المستوى 1: عرض الصفوف ──
  function _buildClassCards() {
    const classes      = DB.getClasses();
    const classEntries = Object.entries(classes);
    if (!classEntries.length) return `
      <div class="empty-state" style="padding:56px">
        <div class="empty-icon">🏫</div>
        <p>لا توجد صفوف بعد</p>
        <button class="btn-primary mt-12" onclick="AdminUI.showClassModal()">+ إضافة أول صف</button>
      </div>`;
    const cards = classEntries.map(([cid, cls]) => {
      const secs     = Object.entries(cls.sections || {});
      const stuCount = secs.reduce((acc, [sid]) => acc + DB.getStudentsBySection(sid).length, 0);
      return `
      <div class="cls-mgr-card">
        <div class="cls-mgr-top">
          <div class="cls-mgr-badge ${cls.level === 'إعدادية' ? 'purple' : 'blue'}">${cls.level}</div>
          <div class="cls-mgr-actions">
            <button class="btn-icon primary" title="تعديل الصف"
              onclick="event.stopPropagation();AdminUI.showClassModal('${cid}')">✏️</button>
            <button class="btn-icon danger" title="حذف الصف"
              onclick="event.stopPropagation();AdminUI.deleteClass('${cid}')">🗑️</button>
          </div>
        </div>
        <div class="cls-mgr-name" onclick="AdminUI._svShowSections('${cid}')">${esc(cls.name)}</div>
        <div class="cls-mgr-stats">
          <span>📋 ${secs.length} شعبة</span>
          <span>👨‍🎓 ${stuCount} طالب</span>
        </div>
        <div class="cls-mgr-secs">
          ${secs.slice(0,4).map(([,s])=>`<span class="chip gray xs">${esc(s.name)}</span>`).join("")}
          ${secs.length > 4 ? `<span class="text-muted text-xs">+${secs.length-4}</span>` : ""}
        </div>
        <div class="cls-mgr-footer">
          <button class="btn-ghost w-full cls-enter-btn"
            onclick="AdminUI._svShowSections('${cid}')">
            عرض الشعب ←
          </button>
        </div>
      </div>`;
    }).join("");
    return `<div class="cls-mgr-grid">${cards}</div>`;
  }

  function _svShowClasses() {
    _svState = { classId: null, sectionId: null };
    const el = document.getElementById("svContent");
    if (el) el.innerHTML = _buildClassCards();
    App.clearBackOverride();
  }

  function renderSectionsView() {
    _svState = { classId: null, sectionId: null };
    App.clearBackOverride();
    return `
    <div class="page active" id="page-sections-view">
      <div class="page-header">
        <h2>🏫 إدارة الصفوف والشعب</h2>
        <button class="btn-primary" onclick="AdminUI.showClassModal()">+ إضافة صف</button>
      </div>
      <div id="svContent">${_buildClassCards()}</div>
    </div>`;
  }

  // ── المستوى 2: عرض شعب الصف ──
  function _svShowSections(classId) {
    _svState.classId   = classId;
    _svState.sectionId = null;
    App.setBackOverride(() => _svShowClasses());
    const cls        = DB.getClass(classId);
    const sections   = cls?.sections || {};
    const secEntries = Object.entries(sections);
    const users      = DB.getUsers();
    const yr         = getCurrentYear();
    const grades     = DB.getGrades(yr);

    const secCards = secEntries.length ? secEntries.map(([sid, sec]) => {
      const teacher   = sec.teacherId ? users[sec.teacherId] : null;
      const students  = DB.getStudentsBySection(sid);
      const passCount = students.filter(s =>
        Number(calcAverage(grades[s.id]||{})) >= PASS_PERCENT).length;
      return `
      <div class="sv-sec-card">
        <div class="sv-sec-main" onclick="AdminUI._svShowStudents('${classId}','${sid}')">
          <div class="sv-sec-icon">📋</div>
          <div class="sv-sec-info">
            <div class="sv-sec-name">شعبة ${esc(sec.name)}</div>
            <div class="sv-sec-meta">
              ${students.length} طالب
              ${students.length ? `&nbsp;|&nbsp; ✅ ناجح: ${passCount}` : ""}
              ${teacher ? `&nbsp;|&nbsp; 👨‍🏫 ${esc(teacher.name)}` : ""}
            </div>
          </div>
          <div class="sv-arrow">←</div>
        </div>
        <div class="sv-sec-actions">
          <button class="btn-ghost btn-xs"
            onclick="AdminUI.showSectionModal('${classId}','${sid}')">✏️ تعديل</button>
          <button class="btn-ghost btn-xs"
            onclick="AdminUI.showAddStudentToSection('${classId}','${sid}')">+ طالب</button>
          <button class="btn-ghost btn-xs"
            onclick="AdminUI.showImportToSection('${classId}','${sid}')">📥 استيراد</button>
          <button class="btn-danger btn-xs"
            onclick="AdminUI._confirmDeleteSection('${classId}','${sid}','${esc(sec.name)}')">🗑 حذف</button>
        </div>
      </div>`;
    }).join("") : `
      <div class="empty-state" style="padding:40px">
        <div class="empty-icon">📋</div>
        <p>لا توجد شعب في هذا الصف بعد</p>
        <button class="btn-primary mt-12"
          onclick="AdminUI.showAddSectionModal('${classId}')">+ إضافة شعبة</button>
      </div>`;

    document.getElementById("svContent").innerHTML = `
      <div class="sv-breadcrumb">
        <button class="sv-back-btn" onclick="App.navigate('sections-view')">← الصفوف</button>
        <span class="sv-breadcrumb-sep">/</span>
        <span class="sv-breadcrumb-cur">${esc(cls?.name||"")}</span>
        <div style="margin-right:auto;display:flex;gap:8px">
          <button class="btn-secondary btn-sm"
            onclick="AdminUI.showClassModal('${classId}')">✏️ تعديل الصف</button>
          <button class="btn-primary btn-sm"
            onclick="AdminUI.showAddSectionModal('${classId}')">+ إضافة شعبة</button>
        </div>
      </div>
      <div class="sv-sec-list">${secCards}</div>`;
  }

  // ── المستوى 3: عرض طلاب الشعبة ──
  function _svShowStudents(classId, sectionId) {
    _svState.classId   = classId;
    _svState.sectionId = sectionId;
    App.setBackOverride(() => _svShowSections(classId));
    const cls      = DB.getClass(classId);
    const sec      = cls ? DB.getSection(classId, sectionId) : null;
    const students = DB.getStudentsBySection(sectionId);
    const yr       = getCurrentYear();
    const grades   = DB.getGrades(yr);

    const rows = students.length ? students.map((s, i) => {
      const avg  = calcAverage(grades[s.id]||{});
      const pass = Number(avg) >= PASS_PERCENT;
      return `
      <tr class="sv-stu-row" onclick="AdminUI.showStudentDetails('${s.id}')">
        <td class="text-center text-muted">${i+1}</td>
        <td>
          <div class="flex items-center gap-10">
            <div class="stu-card-avatar" style="width:34px;height:34px;font-size:14px">${s.name.charAt(0)}</div>
            <div>
              <div class="fw-600">${esc(s.name)}</div>
              <div class="text-muted text-xs">${formatDate(s.birthDate)||"—"}</div>
            </div>
          </div>
        </td>
        <td class="text-center">${s.gender||"—"}</td>
        <td class="text-center fw-bold ${pass?'grade-pass':'grade-fail'}">${avg}%</td>
        <td class="text-center"><span class="chip ${pass?'green':'red'} sm">${pass?'ناجح':'راسب'}</span></td>
        <td class="text-center" onclick="event.stopPropagation()">
          <button class="btn-ghost btn-xs" onclick="AdminUI.showStudentModal('${s.id}')">✏️</button>
          <button class="btn-danger btn-xs" onclick="AdminUI.deleteSectionStudent('${s.id}','${classId}','${sectionId}')">🗑</button>
        </td>
      </tr>`;
    }).join("") :
    `<tr><td colspan="6"><div class="empty-state" style="padding:24px">
      <div class="empty-icon">👥</div><p>لا يوجد طلاب في هذه الشعبة</p>
    </div></td></tr>`;

    document.getElementById("svContent").innerHTML = `
      <div class="sv-breadcrumb">
        <button class="sv-back-btn" onclick="AdminUI._svShowSections('${classId}')">← ${esc(cls?.name||"")}</button>
        <span class="sv-breadcrumb-sep">/</span>
        <span class="sv-breadcrumb-cur">شعبة ${esc(sec?.name||"")}</span>
        <div style="margin-right:auto;display:flex;gap:8px">
          <button class="btn-secondary btn-sm" onclick="AdminUI.showImportToSection('${classId}','${sectionId}')">📥 استيراد ملف</button>
          <button class="btn-primary btn-sm" onclick="AdminUI.showAddStudentToSection('${classId}','${sectionId}')">+ طالب جديد</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
          <h3>طلاب شعبة ${esc(sec?.name||"")} — ${esc(cls?.name||"")}</h3>
          <span class="chip blue">${students.length} طالب</span>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th class="text-center">#</th>
                <th>اسم الطالب</th>
                <th class="text-center">الجنس</th>
                <th class="text-center">المعدل</th>
                <th class="text-center">النتيجة</th>
                <th class="text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  // حذف شعبة
  function _confirmDeleteSection(classId, sectionId, secName) {
    const students = DB.getStudentsBySection(sectionId);
    const warn = students.length
      ? `\nتنبيه: يوجد ${students.length} طالب في هذه الشعبة سيتم حذفهم أيضاً!`
      : "";
    confirmAction(`هل تريد حذف شعبة "${secName}"؟${warn}`, async () => {
      // حذف طلاب الشعبة
      for (const s of students) await DB.deleteStudent(s.id);
      await DB.deleteSection(classId, sectionId);
      showToast(`تم حذف شعبة ${secName}`, "success");
      _svShowSections(classId);
    });
  }

  function _switchClassTab(classId) { _svShowSections(classId); }

  /* ---- تفاصيل الطالب ---- */
  function showStudentDetails(studentId) {
    const s        = DB.getStudent(studentId);
    if (!s) return;
    const yr       = getCurrentYear();
    const cls      = DB.getClass(s.classId);
    const sec      = cls ? DB.getSection(s.classId, s.sectionId) : null;
    const grades   = DB.getStudentGrades(yr, studentId);
    const subjects = DB.getSubjects();
    const avg      = calcAverage(grades);
    const pass     = Number(avg) >= PASS_PERCENT;
    const users    = DB.getUsers();
    const parent   = s.parentUID ? users[s.parentUID] : null;

    // إحصاء الحضور
    const attRec = DB.getStudentAttendance(yr, studentId, s.sectionId);
    const pCount = Object.values(attRec).filter(v=>v==="present").length;
    const aCount = Object.values(attRec).filter(v=>v==="absent").length;
    const lCount = Object.values(attRec).filter(v=>v==="excused").length;

    // جدول الدرجات المختصر
    const cols = Object.entries(GRADE_SYSTEM);
    const gradeRows = Object.entries(subjects).map(([subId, sub]) => {
      const g     = grades[subId] || {};
      const total = calcTotal(g);
      const p     = isPass(total);
      return `<tr>
        <td style="font-weight:600">${esc(sub.name)}</td>
        ${cols.map(([k]) => `<td class="text-center">${g[k]??"-"}</td>`).join("")}
        ${GRADE_SHOW_TOTAL?`<td class="fw-bold text-center ${p?'grade-pass':'grade-fail'}">${total}</td>`:""}
        <td class="text-center"><span class="chip ${p?'green':'red'} sm">${p?'ناجح':'راسب'}</span></td>
      </tr>`;
    }).join("");

    openModal(`👤 ${esc(s.name)}`, `
      <!-- بطاقة الطالب -->
      <div class="stu-detail-header">
        <div class="stu-detail-avatar">${esc(s.name.charAt(0))}</div>
        <div>
          <div class="stu-detail-name">${esc(s.name)}</div>
          <div class="text-muted">${esc(cls?.name||"")} — ${esc(sec?.name||"")}</div>
          <div class="flex gap-8 mt-6">
            <span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span>
            <span class="chip blue">معدل ${avg}%</span>
          </div>
        </div>
      </div>

      <!-- المعلومات الشخصية -->
      <div class="detail-grid">
        <div class="detail-item">
          <div class="detail-label">الجنس</div>
          <div class="detail-value">${s.gender||"—"}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">تاريخ الميلاد</div>
          <div class="detail-value">${formatDate(s.birthDate)||"—"}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">تاريخ التسجيل</div>
          <div class="detail-value">${formatDate(s.enrollDate)||"—"}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">ولي الأمر</div>
          <div class="detail-value">${esc(parent?.name||"—")}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">هاتف ولي الأمر</div>
          <div class="detail-value">${esc(parent?.phone||"—")}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">السنة الدراسية</div>
          <div class="detail-value">${yr}</div>
        </div>
      </div>

      <!-- إحصاء الحضور -->
      <div class="flex gap-8 mb-12">
        <div class="stat-card green" style="flex:1;padding:10px;text-align:center">
          <div class="stat-value">${pCount}</div><div class="stat-label">حضور</div>
        </div>
        <div class="stat-card red" style="flex:1;padding:10px;text-align:center">
          <div class="stat-value">${aCount}</div><div class="stat-label">غياب</div>
        </div>
        <div class="stat-card orange" style="flex:1;padding:10px;text-align:center">
          <div class="stat-value">${lCount}</div><div class="stat-label">تأخير</div>
        </div>
      </div>

      <!-- جدول الدرجات -->
      ${Object.keys(subjects).length ? `
      <div class="table-wrapper" style="max-height:240px;overflow-y:auto">
        <table>
          <thead>
            <tr>
              <th>المادة</th>
              ${cols.map(([,c])=>`<th class="text-center">${c.label}</th>`).join("")}
              ${GRADE_SHOW_TOTAL?`<th class="text-center">المجموع</th>`:""}
              <th class="text-center">النتيجة</th>
            </tr>
          </thead>
          <tbody>${gradeRows}</tbody>
        </table>
      </div>` : `<div class="text-muted text-sm text-center">لا توجد درجات مدخلة</div>`}

      <!-- سجل المخالفات -->
      ${(() => {
        const vios = Object.values(DB.getViolations(studentId));
        if (!vios.length) return `<div style="margin-top:14px;padding:10px;background:#f9fafb;border-radius:8px;text-align:center;color:var(--gray-400);font-size:13px">✅ لا توجد مخالفات مسجّلة</div>`;
        const rows2 = vios.sort((a,b)=>(b.date||"")>(a.date||"")?1:-1).map(v=>{
          const sev = VIOLATION_SEV[v.severity]||VIOLATION_SEV.low;
          return `<tr>
            <td style="white-space:nowrap">${formatDate(v.date)}</td>
            <td>${esc(v.type||"")}</td>
            <td><span style="background:${sev.bg};color:${sev.color};padding:2px 7px;border-radius:10px;font-size:11px;font-weight:700">${sev.label}</span></td>
            <td style="color:var(--gray-600);font-size:12px">${esc(v.description||"—")}</td>
            <td style="text-align:center">${v.notifiedParent?'<span class="chip green" style="font-size:10px">أُبلغ</span>':'—'}</td>
          </tr>`;
        }).join("");
        return `<div style="margin-top:14px">
          <div style="font-weight:700;color:#991b1b;margin-bottom:6px;font-size:13px">⚠ سجل المخالفات (${vios.length})</div>
          <div class="table-wrapper" style="max-height:160px;overflow-y:auto">
            <table class="data-table" style="font-size:12px">
              <thead><tr><th>التاريخ</th><th>النوع</th><th>الدرجة</th><th>الوصف</th><th>ولي الأمر</th></tr></thead>
              <tbody>${rows2}</tbody>
            </table>
          </div>
        </div>`;
      })()}
    `, [
      { label: "⚠ تسجيل مخالفة", cls: "btn-danger",    action: `closeModalForce();AdminUI.showAddViolationModal('${studentId}')` },
      { label: "🏆 شهادة PDF",    cls: "btn-primary",   action: `Reports.printStudentCertificate('${studentId}')` },
      { label: "✏️ تعديل",        cls: "btn-secondary", action: `closeModalForce();AdminUI.showStudentModal('${studentId}')` },
      { label: "إغلاق",           cls: "btn-secondary", action: "closeModalForce()" }
    ], "xl");
  }

  /* ====================================================
     STUDENT PROFILE PAGE - صفحة ملف الطالب الكاملة
     ==================================================== */
  function openStudentProfile(studentId) {
    _profileStudentId = studentId;
    App.navigate("student-profile");
  }

  function renderStudentProfile() {
    const s = _profileStudentId ? DB.getStudent(_profileStudentId) : null;
    if (!s) {
      return `<div class="page active"><div class="empty-state" style="padding:60px">
        <div class="empty-icon">👤</div><p>لم يتم تحديد طالب</p>
        <button class="btn-primary" onclick="App.navigate('students')">← الطلاب</button>
      </div></div>`;
    }
    const yr      = getCurrentYear();
    const cls     = DB.getClass(s.classId);
    const sec     = cls ? DB.getSection(s.classId, s.sectionId) : null;
    const grades  = DB.getStudentGrades(yr, s.id || _profileStudentId);
    const subjects= DB.getSubjects();
    const avg     = calcAverage(grades);
    const pass    = Number(avg) >= PASS_PERCENT;
    const users   = DB.getUsers();
    const parent  = s.parentUID ? users[s.parentUID] : null;
    const _cu2    = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isAdm   = _cu2?.role === ROLES.ADMIN;

    // إحصاء الحضور
    const attRec = DB.getStudentAttendance(yr, _profileStudentId, s.sectionId);
    const pCount = Object.values(attRec).filter(v=>v==="present").length;
    const aCount = Object.values(attRec).filter(v=>v==="absent").length;
    const lCount = Object.values(attRec).filter(v=>v==="excused").length;
    const totalAtt = pCount + aCount + lCount;
    const attPct = totalAtt ? Math.round(pCount/totalAtt*100) : 0;

    // جدول الدرجات
    const gradeRows = Object.entries(subjects).map(([subId, sub]) => {
      const g     = grades[subId] || {};
      const bd    = calcGradeBreakdown(g);
      const total = bd.finalResult;
      const p     = isPass(total);
      return `<tr>
        <td style="font-weight:600">${esc(sub.name)}</td>
        <td class="text-center">${bd.m1||"—"}</td>
        <td class="text-center">${bd.m2||"—"}</td>
        <td class="text-center" style="background:#f0f9ff">${bd.term1||"—"}</td>
        <td class="text-center">${bd.mid||"—"}</td>
        <td class="text-center">${bd.m3||"—"}</td>
        <td class="text-center">${bd.m4||"—"}</td>
        <td class="text-center" style="background:#f0f9ff">${bd.term2||"—"}</td>
        ${bd.hasEY?`<td class="text-center">${bd.ey}</td>`:`<td class="text-center text-muted">—</td>`}
        <td class="text-center fw-bold ${p?'grade-pass':'grade-fail'}">${total}</td>
        <td class="text-center"><span class="chip ${p?'green':'red'} sm">${p?'ناجح':'راسب'}</span></td>
      </tr>`;
    }).join("");

    // قائمة الحضور التفصيلية
    const attEntries = Object.entries(attRec).sort((a,b)=>a[0]>b[0]?-1:1).slice(0,30);
    const attRows = attEntries.map(([date,status])=>{
      const lbl = ATTEND_LABELS[status]||status;
      const col = status==="present"?"green":status==="absent"?"red":"orange";
      return `<tr><td>${formatDate(date)}</td><td><span class="chip ${col} sm">${lbl}</span></td></tr>`;
    }).join("") || `<tr><td colspan="2" class="text-center text-muted">لا توجد سجلات</td></tr>`;

    // خيارات نموذج المخالفة
    const typeOpts = VIOLATION_TYPES.map(t=>`<option value="${t}">${t}</option>`).join("");
    const sevOpts  = Object.entries(VIOLATION_SEV).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("");

    return `
    <div class="page active" id="page-student-profile">
      <!-- رأس الصفحة -->
      <div class="page-header" style="flex-wrap:wrap;gap:8px">
        <div style="display:flex;align-items:center;gap:10px">
          <button class="btn-secondary btn-sm" onclick="App.navigate('students')" style="font-size:18px;padding:4px 12px">←</button>
          <h2 style="margin:0">👤 ${esc(s.name)}</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${isAdm?`<button class="btn-secondary btn-sm" onclick="AdminUI.showStudentModal('${_profileStudentId}')">✏️ تعديل</button>`:""}
          <button class="btn-secondary btn-sm" onclick="Reports.printStudentCertificate('${_profileStudentId}')">🏆 شهادة PDF</button>
          <button class="btn-secondary btn-sm" onclick="Reports.showAcademicHistory('${_profileStudentId}')">📚 السجل الأكاديمي</button>
        </div>
      </div>

      <!-- بطاقة المعلومات الرئيسية -->
      <div class="card" style="margin-bottom:16px">
        <div class="card-body" style="padding:20px">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div style="width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--brand-700));
                        display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;color:#fff;flex-shrink:0">
              ${esc(s.name.charAt(0))}
            </div>
            <div style="flex:1;min-width:200px">
              <div style="font-size:22px;font-weight:700;color:var(--gray-900);margin-bottom:4px">${esc(s.name)}</div>
              <div style="color:var(--gray-500);font-size:14px;margin-bottom:8px">
                ${esc(cls?.name||"—")} &nbsp;•&nbsp; ${esc(sec?.name||"—")} &nbsp;•&nbsp; ${yr}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <span class="chip ${pass?'green':'red'}">${pass?'✅ ناجح':'❌ راسب'}</span>
                <span class="chip blue">📊 معدل ${avg}%</span>
                <span class="chip ${attPct>=80?'green':attPct>=60?'orange':'red'}">📅 حضور ${attPct}%</span>
              </div>
            </div>
            <div class="detail-grid" style="flex:2;min-width:260px;margin:0">
              <div class="detail-item"><div class="detail-label">الجنس</div><div class="detail-value">${s.gender||"—"}</div></div>
              <div class="detail-item"><div class="detail-label">تاريخ الميلاد</div><div class="detail-value">${formatDate(s.birthDate)||"—"}</div></div>
              <div class="detail-item"><div class="detail-label">تاريخ التسجيل</div><div class="detail-value">${formatDate(s.enrollDate)||"—"}</div></div>
              <div class="detail-item"><div class="detail-label">ولي الأمر</div><div class="detail-value">${esc(parent?.name||"—")}</div></div>
              <div class="detail-item"><div class="detail-label">هاتف ولي الأمر</div><div class="detail-value">${esc(parent?.phone||"—")}</div></div>
              <div class="detail-item"><div class="detail-label">رقم الطالب</div><div class="detail-value" style="font-family:monospace;font-size:11px">${_profileStudentId}</div></div>
            </div>
          </div>
        </div>
      </div>

      <!-- بطاقات الإحصاء السريع -->
      <div class="stats-grid" style="margin-bottom:16px">
        <div class="stat-card green">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${pCount}</div>
          <div class="stat-label">أيام الحضور</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">❌</div>
          <div class="stat-value">${aCount}</div>
          <div class="stat-label">أيام الغياب</div>
        </div>
        <div class="stat-card orange">
          <div class="stat-icon">⏰</div>
          <div class="stat-value">${lCount}</div>
          <div class="stat-label">مجاز / متأخر</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-icon">📊</div>
          <div class="stat-value">${avg}%</div>
          <div class="stat-label">المعدل العام</div>
        </div>
      </div>

      <!-- تبويبات -->
      <div class="sp-tabs" id="spTabs">
        <button class="sp-tab active" onclick="AdminUI._spTab('grades',this)">📋 الدرجات</button>
        <button class="sp-tab" onclick="AdminUI._spTab('attendance',this)">📅 الحضور</button>
        <button class="sp-tab" onclick="AdminUI._spTab('behavior',this)">⚠ السلوك والمخالفات</button>
      </div>

      <!-- محتوى: الدرجات -->
      <div id="sp-panel-grades" class="sp-panel">
        <div class="card">
          <div class="card-header"><h3>📋 الدرجات — ${yr}</h3></div>
          <div class="card-body" style="padding:0">
            ${Object.keys(subjects).length ? `
            <div class="table-wrapper" style="overflow-x:auto">
              <table class="data-table" style="min-width:800px">
                <thead>
                  <tr>
                    <th>المادة</th>
                    <th class="text-center">شهري 1</th>
                    <th class="text-center">شهري 2</th>
                    <th class="text-center" style="background:#dbeafe">الفصل الأول</th>
                    <th class="text-center">نصف السنة</th>
                    <th class="text-center">شهري 3</th>
                    <th class="text-center">شهري 4</th>
                    <th class="text-center" style="background:#dbeafe">الفصل الثاني</th>
                    <th class="text-center">آخر السنة</th>
                    <th class="text-center">المجموع</th>
                    <th class="text-center">النتيجة</th>
                  </tr>
                </thead>
                <tbody>${gradeRows}</tbody>
              </table>
            </div>` : `<div class="empty-state" style="padding:40px"><div class="empty-icon">📋</div><p>لا توجد درجات مدخلة</p></div>`}
          </div>
        </div>
      </div>

      <!-- محتوى: الحضور -->
      <div id="sp-panel-attendance" class="sp-panel" style="display:none">
        <div class="card">
          <div class="card-header"><h3>📅 سجل الحضور — آخر 30 يوم</h3></div>
          <div class="card-body" style="padding:0">
            <div class="table-wrapper">
              <table class="data-table">
                <thead><tr><th>التاريخ</th><th class="text-center">الحالة</th></tr></thead>
                <tbody>${attRows}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- محتوى: السلوك -->
      <div id="sp-panel-behavior" class="sp-panel" style="display:none">
        ${isAdm ? `
        <!-- نموذج تسجيل مخالفة جديدة -->
        <div class="card" style="margin-bottom:16px;border-right:4px solid #dc2626">
          <div class="card-header" style="cursor:pointer" onclick="AdminUI._spToggleVioForm()">
            <h3 style="color:#dc2626;margin:0">➕ تسجيل مخالفة جديدة</h3>
            <span id="spVioToggle">▼</span>
          </div>
          <div id="spVioFormBody" class="card-body">
            <div class="form-row" style="align-items:flex-end">
              <div class="form-group" style="flex:2">
                <label>نوع المخالفة</label>
                <select class="form-control" id="spVioType">${typeOpts}</select>
              </div>
              <div class="form-group" style="flex:1">
                <label>الدرجة</label>
                <select class="form-control" id="spVioSev">${sevOpts}</select>
              </div>
              <div class="form-group" style="flex:1">
                <label>التاريخ</label>
                <input type="date" class="form-control" id="spVioDate" value="${todayStr()}">
              </div>
            </div>
            <div class="form-group">
              <label>الوصف / التفاصيل</label>
              <textarea class="form-control" id="spVioDesc" rows="2" placeholder="تفاصيل المخالفة (اختياري)..."></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:20px;margin-top:10px;flex-wrap:wrap">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:14px">
                <input type="checkbox" id="spVioNotify" style="width:16px;height:16px">
                إرسال إشعار لولي الأمر
              </label>
              <button class="btn-primary" style="background:#dc2626;border-color:#dc2626"
                      onclick="AdminUI._spSaveViolation()">
                💾 تسجيل المخالفة
              </button>
            </div>
          </div>
        </div>` : ""}

        <!-- جدول المخالفات -->
        <div id="spVioContainer">
          <!-- تُملأ بواسطة _loadSpVioTable() -->
        </div>
      </div>

    </div>`;
  }

  function _initStudentProfile() {
    _loadSpVioTable();
  }

  function _spTab(tab, btn) {
    document.querySelectorAll(".sp-panel").forEach(p => p.style.display = "none");
    document.querySelectorAll(".sp-tab").forEach(b => b.classList.remove("active"));
    const panel = document.getElementById(`sp-panel-${tab}`);
    if (panel) panel.style.display = "";
    if (btn)   btn.classList.add("active");
    if (tab === "behavior") _loadSpVioTable();
  }

  function _spToggleVioForm() {
    const body   = document.getElementById("spVioFormBody");
    const toggle = document.getElementById("spVioToggle");
    if (!body) return;
    const hidden = body.style.display === "none";
    body.style.display = hidden ? "" : "none";
    if (toggle) toggle.textContent = hidden ? "▼" : "▶";
  }

  async function _spSaveViolation() {
    const stuId = _profileStudentId;
    if (!stuId) return;
    const type   = document.getElementById("spVioType")?.value;
    const sev    = document.getElementById("spVioSev")?.value;
    const date   = document.getElementById("spVioDate")?.value || todayStr();
    const desc   = (document.getElementById("spVioDesc")?.value||"").trim();
    const notify = document.getElementById("spVioNotify")?.checked;
    const user   = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const vio    = { type, severity: sev, description: desc, date,
                     recordedBy: user?.name||"", recordedByUid: user?.uid||"",
                     notifiedParent: false, createdAt: new Date().toISOString() };
    await DB.saveViolation(stuId, vio);
    if (notify) await _notifyViolationParent(stuId, null, vio);
    // إعادة تعيين النموذج
    const descEl = document.getElementById("spVioDesc");
    if (descEl) descEl.value = "";
    const dateEl = document.getElementById("spVioDate");
    if (dateEl)  dateEl.value = todayStr();
    const notEl  = document.getElementById("spVioNotify");
    if (notEl)   notEl.checked = false;
    showToast("✅ تم تسجيل المخالفة", "success");
    _loadSpVioTable();
  }

  function _loadSpVioTable() {
    const container = document.getElementById("spVioContainer");
    if (!container || !_profileStudentId) return;
    const vios = Object.values(DB.getViolations(_profileStudentId))
      .sort((a,b) => (b.date||"") > (a.date||"") ? 1 : -1);
    if (!vios.length) {
      container.innerHTML = `
        <div class="card">
          <div class="card-body" style="text-align:center;padding:40px;color:var(--gray-400)">
            <div style="font-size:40px;margin-bottom:8px">✅</div>
            <p>لا توجد مخالفات مسجّلة لهذا الطالب</p>
          </div>
        </div>`;
      return;
    }
    const _cu3  = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isAdm = _cu3?.role === ROLES.ADMIN;
    const rows  = vios.map((v,i) => {
      const sev = VIOLATION_SEV[v.severity] || VIOLATION_SEV.low;
      const notif = v.notifiedParent
        ? `<span class="chip green sm">أُبلغ</span>`
        : (isAdm ? `<button class="btn-secondary btn-xs" onclick="AdminUI._spNotifyParent('${v.id||i}')">إشعار ولي الأمر</button>` : "—");
      return `<tr>
        <td class="text-center text-muted">${i+1}</td>
        <td style="white-space:nowrap">${formatDate(v.date)}</td>
        <td>${esc(v.type||"—")}</td>
        <td><span style="background:${sev.bg};color:${sev.color};padding:2px 10px;border-radius:12px;font-size:12px;font-weight:700">${sev.label}</span></td>
        <td style="color:var(--gray-600);font-size:13px">${esc(v.description||"—")}</td>
        <td>${esc(v.recordedBy||"—")}</td>
        <td>${notif}</td>
        ${isAdm ? `<td><button class="btn-danger btn-xs" onclick="AdminUI._spDeleteViolation('${v.id||i}')">🗑</button></td>` : "<td></td>"}
      </tr>`;
    }).join("");
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3 style="color:#991b1b">⚠ سجل المخالفات (${vios.length})</h3>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-center">#</th>
                <th>التاريخ</th>
                <th>النوع</th>
                <th>الدرجة</th>
                <th>الوصف</th>
                <th>المسجِّل</th>
                <th>ولي الأمر</th>
                ${isAdm ? "<th></th>" : "<th></th>"}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function _spDeleteViolation(vioId) {
    confirmAction("حذف هذه المخالفة؟", () => {
      DB.deleteViolation(_profileStudentId, vioId);
      showToast("تم الحذف", "success");
      _loadSpVioTable();
    });
  }

  async function _spNotifyParent(vioId) {
    await _notifyViolationParent(_profileStudentId, vioId);
    _loadSpVioTable();
  }

  /* ---- إضافة شعبة جديدة مع استيراد ملف ---- */
  function showAddSectionModal(preClassId) {
    _secImportData = [];
    const classes = DB.getClasses();
    const users   = DB.getUsers();
    const teachers = Object.entries(users).filter(([,u]) => u.role === ROLES.TEACHER);

    openModal("➕ إضافة شعبة جديدة", `
      <div class="form-row">
        <div class="form-group">
          <label>الصف <span class="required">*</span></label>
          <select id="newSecClass">
            <option value="">-- اختر الصف --</option>
            ${Object.entries(classes).map(([cid,c])=>
              `<option value="${cid}" ${cid===preClassId?'selected':''}>${esc(c.name)}</option>`
            ).join("")}
          </select>
          <span class="field-error hidden" id="errNewSecClass"></span>
        </div>
        <div class="form-group">
          <label>اسم الشعبة <span class="required">*</span></label>
          <input type="text" id="newSecName" placeholder="مثال: أ، ب، ج">
          <span class="field-error hidden" id="errNewSecName"></span>
        </div>
      </div>
      <div class="form-group">
        <label>المدرس المسؤول</label>
        <select id="newSecTeacher">
          <option value="">-- لا يوجد --</option>
          ${teachers.map(([uid,u])=>`<option value="${uid}">${esc(u.name)}</option>`).join("")}
        </select>
      </div>

      <!-- استيراد الطلاب -->
      <div class="import-file-box">
        <div class="import-file-title">📥 استيراد أسماء الطلاب (اختياري)</div>
        <div class="import-file-desc">ارفع ملف Excel أو Word يحتوي على أسماء الطلاب (عمود واحد)</div>
        <div class="flex gap-8 mt-8">
          <label class="btn-secondary btn-sm" style="cursor:pointer">
            📎 اختر ملف
            <input type="file" id="secImportFile" accept=".xlsx,.xls,.docx,.doc"
                   style="display:none" onchange="AdminUI._previewSecImport()">
          </label>
          <button class="btn-ghost btn-sm" onclick="AdminUI._downloadSecTemplate()">⬇ قالب Excel</button>
        </div>
        <div id="secImportPreview" style="margin-top:10px"></div>
      </div>
    `, [
      { label: "✅ حفظ الشعبة", cls: "btn-primary",   action: "AdminUI._saveNewSection()" },
      { label: "إلغاء",         cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  async function _previewSecImport() {
    const file = document.getElementById("secImportFile")?.files?.[0];
    const preview = document.getElementById("secImportPreview");
    if (!preview || !file) return;
    _secImportData = [];

    const ext = file.name.split(".").pop().toLowerCase();
    try {
      if (ext === "xlsx" || ext === "xls") {
        await _parseExcelFile(file, preview);
      } else if (ext === "docx" || ext === "doc") {
        await _parseWordFile(file, preview);
      } else {
        preview.innerHTML = `<div class="field-error">صيغة الملف غير مدعومة</div>`;
      }
    } catch(e) {
      preview.innerHTML = `<div class="field-error">خطأ في قراءة الملف: ${e.message}</div>`;
    }
  }

  // كلمات أولى شائعة في رؤوس الجداول — لا تبدأ بها الأسماء الحقيقية
  const _NAME_BLACKLIST_FIRST = new Set([
    'اسم','رقم','الشهر','الفصل','الصف','الشعبة','درجة','ملاحظة','تاريخ',
    'المادة','الأستاذ','المدرس','المجموع','الملخص','إجمالي','النتيجة',
    'الدرجة','الامتحان','السنة','الفترة','المبادئ','الأساسية'
  ]);

  // فلتر الأسماء العربية فقط — قواعد صارمة
  function _isArabicName(str) {
    if (!str) return false;
    const s = str.trim();

    // يجب أن يحتوي على حروف عربية فقط ومسافات (لا أرقام لا رموز لا حروف لاتينية)
    if (!/^[\u0600-\u06FF\s]+$/.test(s)) return false;

    // تقسيم إلى كلمات
    const words = s.split(/\s+/).filter(w => w.length > 0);

    // يجب أن يكون بين كلمتين وخمس كلمات (اسم ثنائي إلى خماسي)
    if (words.length < 2 || words.length > 5) return false;

    // كل كلمة بين حرفين و12 حرف
    if (words.some(w => w.length < 2 || w.length > 12)) return false;

    // الكلمة الأولى لا تكون من قائمة رؤوس الجداول
    if (_NAME_BLACKLIST_FIRST.has(words[0])) return false;

    // لا تبدأ كل الكلمات بـ "ال" (مؤشر على جملة وصفية لا اسم شخص)
    const allDefinite = words.every(w => w.startsWith('ال'));
    if (allDefinite) return false;

    return true;
  }

  function _parseExcelFile(file, preview) {
    return new Promise((resolve, reject) => {
      if (!window.XLSX) { reject(new Error("مكتبة Excel لم تُحمَّل")); return; }
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const wb   = XLSX.read(e.target.result, { type: "binary" });
          const ws   = wb.Sheets[wb.SheetNames[0]];
          const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          // فحص كل خلية في كل صف لاستخراج الأسماء العربية فقط
          const names = [];
          data.forEach(row => {
            row.forEach(cell => {
              const val = cell?.toString().trim();
              if (_isArabicName(val)) names.push(val);
            });
          });
          _secImportData = [...new Set(names)]; // إزالة المكررات
          _renderSecImportPreview(preview);
          resolve();
        } catch(err) { reject(err); }
      };
      reader.onerror = reject;
      reader.readAsBinaryString(file);
    });
  }

  // ══════════════════════════════════════════════════════
  //  قراءة .docx بدون مكتبة خارجية — ZIP + DecompressionStream
  // ══════════════════════════════════════════════════════

  function _parseWordFile(file, preview) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async e => {
        try {
          const xmlText = await _extractDocxXml(e.target.result);
          const names   = _extractNamesFromXml(xmlText);
          _secImportData = names;
          _renderSecImportPreview(preview);
          resolve();
        } catch(err) {
          preview.innerHTML = `<div class="field-error">خطأ في قراءة الملف: ${err.message}</div>`;
          resolve();
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }

  // ── الخطوة 1-4: قراءة ZIP يدوياً واستخراج word/document.xml ──
  async function _extractDocxXml(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view  = new DataView(arrayBuffer);

    // ① إيجاد EOCD (End of Central Directory) — التوقيع PK\x05\x06
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054B50) { eocd = i; break; }
    }
    if (eocd === -1) throw new Error("ليس ملف ZIP صالح");

    const cdCount  = view.getUint16(eocd + 8,  true); // عدد الإدخالات
    const cdOffset = view.getUint32(eocd + 16, true); // موقع Central Directory

    // ② تصفح Central Directory للبحث عن word/document.xml
    let entry = null;
    let pos   = cdOffset;
    const dec = new TextDecoder();

    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(pos, true) !== 0x02014B50) break; // توقيع CD entry

      const method   = view.getUint16(pos + 10, true);
      const cmpSize  = view.getUint32(pos + 20, true);
      const fnLen    = view.getUint16(pos + 28, true);
      const exLen    = view.getUint16(pos + 30, true);
      const cmtLen   = view.getUint16(pos + 32, true);
      const lhOffset = view.getUint32(pos + 42, true);
      const fileName = dec.decode(bytes.subarray(pos + 46, pos + 46 + fnLen));

      if (fileName === "word/document.xml") {
        entry = { method, cmpSize, lhOffset };
        break;
      }
      pos += 46 + fnLen + exLen + cmtLen;
    }
    if (!entry) throw new Error("لم يُعثر على word/document.xml داخل الملف");

    // ③ قراءة Local File Header لمعرفة بداية البيانات الفعلية
    if (view.getUint32(entry.lhOffset, true) !== 0x04034B50) throw new Error("Local header تالف");
    const lhFnLen  = view.getUint16(entry.lhOffset + 26, true);
    const lhExLen  = view.getUint16(entry.lhOffset + 28, true);
    const dataStart = entry.lhOffset + 30 + lhFnLen + lhExLen;
    const compressed = bytes.subarray(dataStart, dataStart + entry.cmpSize);

    // ④ فك الضغط
    if (entry.method === 0) {
      // Stored — بدون ضغط
      return dec.decode(compressed);
    }
    if (entry.method === 8) {
      // Deflate — DecompressionStream المدمج في المتصفح
      const ds     = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();
      writer.write(compressed);
      writer.close();

      const chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const total = chunks.reduce((s, c) => s + c.length, 0);
      const out   = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { out.set(c, off); off += c.length; }
      return dec.decode(out);
    }
    throw new Error(`طريقة ضغط غير مدعومة (${entry.method})`);
  }

  // ── الخطوة 5: استخراج الأسماء من XML بـ 3 استراتيجيات ──
  function _extractNamesFromXml(xml) {

    // مساعد: جمع نص w:t من قطعة XML
    function getWText(chunk) {
      const parts = [];
      const re = /<w:t[^>]*>([^<]*)<\/w:t>/g;
      let m;
      while ((m = re.exec(chunk)) !== null) parts.push(m[1]);
      return parts.join("").trim();
    }

    // ── الاستراتيجية 1: جدول Word ──
    // إذا الخلية الأولى رقم (عربي أو هندي) → الخلية الثانية اسم الطالب
    {
      const names  = [];
      const trRe   = /<w:tr[\s>][\s\S]*?<\/w:tr>/g;
      const tcRe   = /<w:tc[\s>][\s\S]*?<\/w:tc>/g;
      let tr;
      while ((tr = trRe.exec(xml)) !== null) {
        const cells = [];
        let tc;
        tcRe.lastIndex = 0;
        while ((tc = tcRe.exec(tr[0])) !== null) cells.push(getWText(tc[0]));
        if (cells.length >= 2 && /^[\d٠١٢٣٤٥٦٧٨٩]+$/.test(cells[0])) {
          const name = cells[1];
          if (_isArabicName(name)) names.push(name);
        }
      }
      if (names.length >= 2) return [...new Set(names)];
    }

    // ── الاستراتيجية 2: قائمة مرقّمة ──
    // فقرات تبدأ بـ "1-" أو "1." أو "١."
    {
      const names = [];
      const pRe   = /<w:p[\s>][\s\S]*?<\/w:p>/g;
      let p;
      while ((p = pRe.exec(xml)) !== null) {
        const text  = getWText(p[0]);
        const match = text.match(/^[\d٠١٢٣٤٥٦٧٨٩]+[\-\.\)\s]\s*(.+)/);
        if (match) {
          const name = match[1].trim();
          if (_isArabicName(name)) names.push(name);
        }
      }
      if (names.length >= 2) return [...new Set(names)];
    }

    // ── الاستراتيجية 3: احتياطي — أسطر عربية فقط ──
    {
      const SKIP = ['درجة','معدل','الفصل','اسم','الصف','المادة','الشهر','الشعبة','إجمالي'];
      const plain = xml.replace(/<[^>]+>/g, "\n");
      const names = plain
        .split(/[\n\r]+/)
        .map(l => l.trim())
        .filter(l => _isArabicName(l) && !SKIP.some(w => l.includes(w)));
      return [...new Set(names)];
    }
  }

  function _renderSecImportPreview(preview) {
    if (!_secImportData.length) {
      preview.innerHTML = `<div class="field-error">لم يتم العثور على أسماء في الملف</div>`;
      return;
    }
    const show = _secImportData.slice(0, 6);
    preview.innerHTML = `
      <div class="import-preview-box">
        <div class="fw-700 mb-6">تم العثور على <span style="color:var(--primary)">${_secImportData.length}</span> اسم</div>
        <div class="import-names-list">
          ${show.map((n,i) => `<span class="import-name-chip">${i+1}. ${n}</span>`).join("")}
          ${_secImportData.length > 6 ? `<span class="text-muted text-sm">... و ${_secImportData.length-6} آخرين</span>` : ""}
        </div>
      </div>`;
  }

  function _downloadSecTemplate() {
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل بعد", "warning"); return; }
    const rows = [["الاسم الكامل"],["محمد علي جاسم"],["فاطمة حسين كريم"],["أحمد عمر سالم"]];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "الطلاب");
    XLSX.writeFile(wb, "قالب_أسماء_الطلاب.xlsx");
  }

  async function _saveNewSection() {
    const classId   = document.getElementById("newSecClass")?.value;
    const secName   = document.getElementById("newSecName")?.value?.trim();
    const teacherId = document.getElementById("newSecTeacher")?.value;

    // التحقق
    let valid = true;
    if (!classId) { _showFieldError("errNewSecClass", "اختر الصف"); valid = false; }
    if (!secName) { _showFieldError("errNewSecName", "أدخل اسم الشعبة"); valid = false; }
    if (!valid) return;

    // التحقق من عدم التكرار
    const existingSecs = Object.values(DB.getSections(classId));
    if (existingSecs.some(s => s.name === secName)) {
      _showFieldError("errNewSecName", "هذه الشعبة موجودة مسبقاً"); return;
    }

    const secId = genId("sec");
    await DB.saveSection(classId, secId, { name: secName, teacherId: teacherId || "" });

    // استيراد الطلاب إذا وجدوا
    let importedCount = 0;
    if (_secImportData.length) {
      for (const name of _secImportData) {
        if (!name) continue;
        const sid = genId("stu");
        await DB.saveStudent(sid, {
          name, gender: "ذكر", birthDate: "", classId, sectionId: secId,
          parentUID: "", enrollDate: todayStr()
        });
        importedCount++;
      }
    }

    _secImportData = [];
    closeModalForce();

    const msg = importedCount
      ? `تم إنشاء الشعبة "${secName}" وإضافة ${importedCount} طالب`
      : `تم إنشاء الشعبة "${secName}"`;
    showToast(msg, "success");
    App.navigate("sections-view");
    setTimeout(() => AdminUI._svShowSections(classId), 50);
  }

  /* ---- إضافة طالب مباشرة لشعبة ---- */
  function showAddStudentToSection(classId, sectionId) {
    const cls = DB.getClass(classId);
    const sec = cls ? DB.getSection(classId, sectionId) : null;
    openModal(`➕ إضافة طالب — ${cls?.name||""} ${sec?.name||""}`, `
      <div class="form-group">
        <label>اسم الطالب الكامل <span class="required">*</span></label>
        <input type="text" id="quickStuName" placeholder="الاسم الثلاثي أو الرباعي">
        <span class="field-error hidden" id="errQuickStu"></span>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>الجنس</label>
          <select id="quickStuGender">
            <option value="ذكر">ذكر</option><option value="أنثى">أنثى</option>
          </select>
        </div>
        <div class="form-group">
          <label>تاريخ الميلاد</label>
          <input type="date" id="quickStuBirth">
        </div>
      </div>
    `, [
      { label: "✅ إضافة", cls: "btn-primary",
        action: `AdminUI._saveQuickStudent('${classId}','${sectionId}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function _saveQuickStudent(classId, sectionId) {
    const name = document.getElementById("quickStuName")?.value?.trim();
    if (!name || name.length < 3) {
      _showFieldError("errQuickStu", "أدخل الاسم (3 أحرف على الأقل)"); return;
    }
    const sid = genId("stu");
    await DB.saveStudent(sid, {
      name,
      gender:    document.getElementById("quickStuGender")?.value || "ذكر",
      birthDate: document.getElementById("quickStuBirth")?.value  || "",
      classId, sectionId, parentUID: "", enrollDate: todayStr()
    });
    closeModalForce();
    showToast(`تم إضافة ${name}`, "success");
    _svShowStudents(classId, sectionId);
  }

  /* ---- استيراد ملف لشعبة موجودة ---- */
  function showImportToSection(classId, sectionId) {
    _secImportData = [];
    const cls = DB.getClass(classId);
    const sec = cls ? DB.getSection(classId, sectionId) : null;
    openModal(`📥 استيراد طلاب — ${cls?.name||""} ${sec?.name||""}`, `
      <div class="import-file-box">
        <div class="import-file-desc">ارفع ملف Excel أو Word يحتوي على الأسماء</div>
        <div class="flex gap-8 mt-8">
          <label class="btn-secondary btn-sm" style="cursor:pointer">
            📎 اختر ملف
            <input type="file" id="secImportFile" accept=".xlsx,.xls,.docx,.doc"
                   style="display:none" onchange="AdminUI._previewSecImport()">
          </label>
          <button class="btn-ghost btn-sm" onclick="AdminUI._downloadSecTemplate()">⬇ قالب Excel</button>
        </div>
        <div id="secImportPreview" style="margin-top:10px"></div>
      </div>
    `, [
      { label: "✅ استيراد", cls: "btn-primary",
        action: `AdminUI._doImportToSection('${classId}','${sectionId}')` },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  async function _doImportToSection(classId, sectionId) {
    if (!_secImportData.length) { showToast("لا يوجد أسماء للاستيراد", "error"); return; }
    const existing = DB.getStudentsBySection(sectionId).map(s => s.name.trim());
    let imported = 0, skipped = 0;
    for (const name of _secImportData) {
      if (!name) continue;
      if (existing.includes(name)) { skipped++; continue; }
      await DB.saveStudent(genId("stu"), {
        name, gender: "ذكر", birthDate: "", classId, sectionId,
        parentUID: "", enrollDate: todayStr()
      });
      imported++;
    }
    _secImportData = [];
    closeModalForce();
    showToast(`تم استيراد ${imported} طالب${skipped?` (تجاهل ${skipped} مكرر)`:""}`, "success");
    _svShowStudents(classId, sectionId);
  }

  /* ====================================================
     OFFICIAL LETTERS - الكتب الرسمية
     ==================================================== */

  const _LETTER_TYPES = {
    "health":       { label: "🏥 كتاب إلى وزارة الصحة",   to: "وزارة الصحة العراقية" },
    "thanks":       { label: "🌟 كتاب شكر للطالب",         to: "الطالب/ة" },
    "appreciation": { label: "🏆 كتاب تقديري",             to: "جهة عامة" },
    "intro":        { label: "📄 كتاب تعريفي",             to: "الجهة المختصة" },
    "leave":        { label: "📝 كتاب إجازة",              to: "ولي الأمر" },
    "noobj":        { label: "✅ كتاب عدم ممانعة",         to: "الجهة المختصة" },
    "custom":       { label: "✍️ كتاب حر (نص مخصص)",      to: "الجهة المختصة" },
  };

  function renderOfficialLetters() {
    const students  = Object.entries(DB.getStudents());
    const adminUser = Object.entries(DB.getUsers()).find(([,u]) => u.role === "admin");
    const adminName = adminUser ? adminUser[1].name : "";

    return `
    <div class="page active" id="page-letters">
      <div class="page-header">
        <h2>📜 الكتب الرسمية</h2>
        <span class="chip blue">${Object.keys(_LETTER_TYPES).length} أنواع</span>
      </div>

      <div class="letters-layout">

        <!-- لوحة الإعدادات -->
        <div class="letter-controls">
          <div class="card">
            <div class="card-header"><h3>⚙️ إعداد الكتاب</h3></div>
            <div class="card-body" style="padding:16px;display:flex;flex-direction:column;gap:12px">

              <div class="form-group" style="margin:0">
                <label>نوع الكتاب <span class="required">*</span></label>
                <select id="letterType" onchange="AdminUI.onLetterTypeChange()">
                  <option value="">-- اختر نوع الكتاب --</option>
                  ${Object.entries(_LETTER_TYPES).map(([k,t]) =>
                    `<option value="${k}">${t.label}</option>`).join("")}
                </select>
              </div>

              <div class="form-group" style="margin:0">
                <label>اسم الطالب <span class="required">*</span></label>
                <select id="letterStudent" onchange="AdminUI.updateLetterPreview()">
                  <option value="">-- اختر الطالب --</option>
                  ${students.map(([id,s]) => {
                    const cls = DB.getClass(s.classId);
                    const sec = cls ? DB.getSection(s.classId, s.sectionId) : null;
                    return `<option value="${id}">${esc(s.name)} — ${esc(cls?.name||"")}${sec?" / "+esc(sec.name):""}</option>`;
                  }).join("")}
                </select>
              </div>

              <div class="form-group" style="margin:0">
                <label>الجهة المُرسَل إليها</label>
                <input type="text" id="letterTo"
                  placeholder="مثال: وزارة الصحة العراقية"
                  oninput="AdminUI.updateLetterPreview()">
              </div>

              <div class="form-group" style="margin:0" id="letterReasonGroup">
                <label id="letterReasonLabel">الغرض / السبب</label>
                <textarea id="letterReason" rows="3"
                  placeholder="اكتب سبب الكتاب أو الغرض منه..."
                  oninput="AdminUI.updateLetterPreview()"></textarea>
              </div>

              <div class="form-group" style="margin:0;display:none" id="letterCustomBodyGroup">
                <label>نص الكتاب (كامل)</label>
                <textarea id="letterCustomBody" rows="6"
                  placeholder="اكتب نص الكتاب كاملاً..."
                  oninput="AdminUI.updateLetterPreview()"></textarea>
              </div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
                <div class="form-group" style="margin:0">
                  <label>رقم الكتاب</label>
                  <input type="text" id="letterNumber"
                    value="${_genLetterNumber()}"
                    oninput="AdminUI.updateLetterPreview()">
                </div>
                <div class="form-group" style="margin:0">
                  <label>التاريخ</label>
                  <input type="date" id="letterDate" value="${todayStr()}"
                    oninput="AdminUI.updateLetterPreview()">
                </div>
              </div>

              <div class="form-group" style="margin:0">
                <label>اسم المدير الموقِّع</label>
                <input type="text" id="letterPrincipal"
                  value="${esc(adminName)}"
                  oninput="AdminUI.updateLetterPreview()">
              </div>

              <div style="display:flex;gap:8px;padding-top:4px">
                <button class="btn-primary" style="flex:1" onclick="AdminUI.printLetter()">🖨️ طباعة</button>
                <button class="btn-secondary" style="flex:1" onclick="AdminUI.exportLetterPDF()">📄 PDF</button>
              </div>

            </div>
          </div>
        </div>

        <!-- معاينة الكتاب -->
        <div class="letter-preview-wrap">
          <div class="letter-preview-toolbar">
            <span class="text-sm text-muted">👁 معاينة الكتاب الرسمي</span>
            <span class="chip blue" id="letterTypeChip">اختر النوع</span>
          </div>
          <div id="letterPreviewArea" class="letter-preview-area">
            <div class="empty-state" style="padding:80px 40px">
              <div class="empty-icon">📜</div>
              <p>اختر نوع الكتاب واسم الطالب لمعاينة الكتاب الرسمي</p>
              <small class="text-muted">الكتاب سيظهر هنا جاهزاً للطباعة</small>
            </div>
          </div>
        </div>

      </div>
    </div>`;
  }

  function _genLetterNumber() {
    const d = new Date();
    const rand = Math.floor(Math.random() * 900) + 100;
    return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${rand}`;
  }

  function onLetterTypeChange() {
    const type  = document.getElementById("letterType")?.value;
    const toEl  = document.getElementById("letterTo");
    const chip  = document.getElementById("letterTypeChip");
    const customGroup = document.getElementById("letterCustomBodyGroup");
    const reasonLabel = document.getElementById("letterReasonLabel");

    const typeInfo = _LETTER_TYPES[type];
    if (chip) chip.textContent = typeInfo ? typeInfo.label : "اختر النوع";

    // تعبئة الجهة تلقائياً إن كانت فارغة
    if (typeInfo && toEl && !toEl.value) toEl.value = typeInfo.to;

    // نص مخصص: إظهار حقل النص الكامل
    if (customGroup) customGroup.style.display = type === "custom" ? "block" : "none";

    // تغيير label الغرض حسب النوع
    if (reasonLabel) {
      const labels = {
        health: "السبب الطبي / الغرض من المراجعة",
        thanks: "سبب الشكر والتقدير",
        appreciation: "مجال التميز / الإنجاز",
        intro: "الغرض من كتاب التعريف",
        leave: "سبب الإجازة",
        noobj: "ما يُطلب عدم الممانعة منه",
        custom: "ملاحظات إضافية",
      };
      reasonLabel.textContent = labels[type] || "الغرض / السبب";
    }

    updateLetterPreview();
  }

  function updateLetterPreview() {
    const type       = document.getElementById("letterType")?.value;
    const stuId      = document.getElementById("letterStudent")?.value;
    const toField    = document.getElementById("letterTo")?.value || "";
    const reason     = document.getElementById("letterReason")?.value || "";
    const customBody = document.getElementById("letterCustomBody")?.value || "";
    const number     = document.getElementById("letterNumber")?.value || _genLetterNumber();
    const dateVal    = document.getElementById("letterDate")?.value || todayStr();
    const principal  = document.getElementById("letterPrincipal")?.value || "مدير المدرسة";
    const area       = document.getElementById("letterPreviewArea");
    if (!area) return;

    if (!type || !stuId) {
      area.innerHTML = `<div class="empty-state" style="padding:80px 40px"><div class="empty-icon">📜</div><p>اختر نوع الكتاب واسم الطالب لمعاينة الكتاب الرسمي</p><small class="text-muted">الكتاب سيظهر هنا جاهزاً للطباعة</small></div>`;
      return;
    }

    area.innerHTML = _buildLetterHTML(type, stuId, toField, reason, customBody, number, dateVal, principal);
  }

  function _buildLetterHTML(type, stuId, toField, reason, customBody, number, dateVal, principal) {
    const s = DB.getStudent(stuId);
    if (!s) return "";
    const set  = DB.getSettings();
    const cls  = DB.getClass(s.classId);
    const sec  = cls ? DB.getSection(s.classId, s.sectionId) : null;
    const yr   = getCurrentYear();
    const date = dateVal
      ? new Date(dateVal).toLocaleDateString("ar-IQ", {year:"numeric",month:"long",day:"numeric"})
      : formatDate(todayStr());
    const to   = esc(toField || (_LETTER_TYPES[type]?.to) || "الجهة المختصة");
    const prin = esc(principal || "مدير المدرسة");
    const schoolNameE = esc(set.schoolName);
    const stuNameE    = esc(s.name);
    const clsNameE    = esc(cls?.name||"");
    const secNameE    = esc(sec?.name||"");
    const reasonE     = reason ? esc(reason) : "";
    const isFemale     = s.gender === "أنثى";
    const gTitle       = isFemale ? "الطالبة" : "الطالب";
    const pronounSuffix= isFemale ? "ها" : "ه";

    let body = "";

    switch (type) {
      case "health":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            يُفيد ${schoolNameE} بأن ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            الدارس/ة في الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            للسنة الدراسية <strong>${yr}</strong>،
            ${reasonE
              ? `بحاجة إلى <strong>${reasonE}</strong>`
              : "بحاجة إلى مراجعة طبية"}
            لدواعٍ صحية.
          </p>
          <p class="ltr-para">
            لذا نرجو من سيادتكم تقديم التسهيلات اللازمة ل${pronounSuffix} وتذليل
            جميع العقبات التي قد تواج${pronounSuffix}،
            ولكم منّا جزيل الشكر والتقدير.
          </p>`;
        break;

      case "thanks":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            يسعد إدارة <strong>${schoolNameE}</strong> أن تتقدم بخالص الشكر
            والتقدير إلى ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            الدارس/ة في الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            للسنة الدراسية <strong>${yr}</strong>
            ${reasonE ? `، وذلك لـ<strong>${reasonE}</strong>` : `، وذلك لتميز${pronounSuffix} وحسن سلوك${pronounSuffix}`}.
          </p>
          <p class="ltr-para">
            نتمنى ل${pronounSuffix} مزيداً من التقدم والنجاح في مسيرت${pronounSuffix} العلمية،
            وأن يكون هذا الكتاب حافزاً للاستمرار في العطاء والتفوق.
          </p>`;
        break;

      case "appreciation":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            تُعرب إدارة <strong>${schoolNameE}</strong> عن تقديرها الكبير
            للجهود المتميزة التي بذل${pronounSuffix} ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            الدارس/ة في الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            خلال السنة الدراسية <strong>${yr}</strong>
            ${reasonE ? `في مجال <strong>${reasonE}</strong>` : ""}.
          </p>
          <p class="ltr-para">
            ويُمنح هذا الكتاب تقديراً واعترافاً بإسهامات${pronounSuffix} المتميزة،
            آملين أن يكون هذا التقدير دافعاً نحو مزيد من الإبداع والتألق.
          </p>`;
        break;

      case "intro":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            يُشهد بأن حامل هذا الكتاب ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            طالب/ة منتظم/ة في <strong>${schoolNameE}</strong>،
            الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            للسنة الدراسية <strong>${yr}</strong>
            ${s.birthDate ? `، مواليد <strong>${formatDate(s.birthDate)}</strong>` : ""}.
          </p>
          <p class="ltr-para">
            ${reasonE
              ? `وقد أُصدر هذا الكتاب لـ<strong>${reasonE}</strong>.`
              : "وقد أُصدر هذا الكتاب بناءً على طلب صاحب/ة الشأن لتقديمه إلى الجهات المختصة."}
            نرجو من الجهات ذات العلاقة تقديم التسهيلات اللازمة ل${pronounSuffix}.
          </p>`;
        break;

      case "leave":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            تُفيد إدارة <strong>${schoolNameE}</strong> بأن ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            الدارس/ة في الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            للسنة الدراسية <strong>${yr}</strong>
            ${reasonE
              ? `قد مُنح/ت إجازة رسمية بسبب <strong>${reasonE}</strong>`
              : "قد مُنح/ت إجازة رسمية"}.
          </p>
          <p class="ltr-para">
            وقد صدر هذا الكتاب بناءً على طلب ولي الأمر وموافقة إدارة المدرسة،
            علماً بأن ${gTitle} ملتزم/ة بالعودة فور انتهاء سبب الإجازة.
          </p>`;
        break;

      case "noobj":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            تُشير إدارة <strong>${schoolNameE}</strong> بأنه لا مانع لديها
            من قِبَل ${gTitle} /
            <strong class="ltr-name">${stuNameE}</strong>
            الدارس/ة في الصف <strong>${clsNameE}</strong>
            شعبة <strong>${secNameE}</strong>
            للسنة الدراسية <strong>${yr}</strong>
            ${reasonE ? `من <strong>${reasonE}</strong>` : "من تقديم هذا الطلب"}.
          </p>
          <p class="ltr-para">
            وقد أُصدر هذا الكتاب بناءً على طلب صاحب/ة الشأن،
            ولا يُعدّ هذا الكتاب تزكيةً أو توصيةً من إدارة المدرسة.
          </p>`;
        break;

      case "custom":
        body = `
          <p class="ltr-salute">تحية طيبة وبعد ،،،</p>
          <p class="ltr-para">
            ${customBody
              ? esc(customBody).replace(/\n/g, "<br>")
              : `يُفيد ${schoolNameE} بأن ${gTitle} / <strong class="ltr-name">${stuNameE}</strong>
                 الدارس/ة في الصف <strong>${clsNameE}</strong>
                 شعبة <strong>${secNameE}</strong>
                 للسنة الدراسية <strong>${yr}</strong>.`}
          </p>`;
        break;
    }

    return `
    <div id="officialLetterDoc"
      style="max-width:720px;margin:0 auto;background:#fff;padding:44px 52px;
             font-family:'Cairo','Segoe UI',sans-serif;direction:rtl;color:#1a1a1a;
             box-sizing:border-box;line-height:1.8">

      <!-- بسملة -->
      <div style="text-align:center;font-size:13px;color:#555;margin-bottom:14px;letter-spacing:0.5px">
        بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيمِ
      </div>

      <!-- ترويسة الكتاب -->
      <div style="display:flex;justify-content:space-between;align-items:flex-start;
                  border-top:4px solid #1d4ed8;border-bottom:1px solid #1d4ed8;
                  padding:14px 0;margin-bottom:24px">
        <div style="font-size:12px;line-height:2;color:#333">
          <div style="font-weight:700;color:#1d4ed8;font-size:14px">${schoolNameE}</div>
          <div>وزارة التربية العراقية</div>
          <div>جمهورية العراق</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:40px;line-height:1">${set.logo||"🏫"}</div>
        </div>
        <div style="text-align:left;font-size:12px;line-height:2;color:#333;min-width:150px">
          <div><span style="color:#64748b">العدد: </span><strong>${number}</strong></div>
          <div><span style="color:#64748b">التاريخ: </span><strong>${date}</strong></div>
        </div>
      </div>

      <!-- المُرسَل إليه -->
      <div style="margin-bottom:22px;font-size:14px;font-weight:600">
        السيد / السيدة المسؤول:
        <span style="font-size:15px;color:#1d4ed8;font-weight:700"> ${to} </span>
        المحترم/ة
      </div>

      <!-- جسم الكتاب -->
      <div style="font-size:14px;line-height:2.3;color:#1a1a1a;min-height:180px">
        ${body}
      </div>

      <!-- الختم والتوقيع -->
      <div style="display:flex;justify-content:space-between;align-items:flex-end;
                  margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0">
        <div style="text-align:center;min-width:140px">
          <div style="width:90px;height:90px;border:2px dashed #94a3b8;border-radius:50%;
                      margin:0 auto 8px;display:flex;align-items:center;justify-content:center;
                      color:#94a3b8;font-size:11px;font-weight:600">
            الختم الرسمي
          </div>
        </div>
        <div style="text-align:center;min-width:220px">
          <div style="font-size:13px;color:#64748b;margin-bottom:8px">مدير المدرسة</div>
          <div style="font-size:16px;font-weight:700;
                      border-bottom:1px solid #1a1a1a;padding-bottom:5px;
                      display:inline-block;min-width:180px">${prin}</div>
          <div style="font-size:11px;color:#64748b;margin-top:5px">التوقيع</div>
        </div>
      </div>

      <!-- ذيل الكتاب -->
      <div style="text-align:center;margin-top:24px;padding-top:10px;
                  border-top:1px solid #f1f5f9;font-size:10px;color:#94a3b8">
        صدر بتاريخ ${date} — ${schoolNameE} — نظام إدارة المدارس العراقية
      </div>

    </div>`;
  }

  async function exportLetterPDF() {
    const area = document.getElementById("officialLetterDoc");
    if (!area) { showToast("لا توجد معاينة — اختر النوع والطالب أولاً", "error"); return; }
    if (!window.html2canvas || !window.jspdf) {
      showToast("مكتبة PDF لم تُحمَّل بعد، حاول مجدداً", "warning"); return;
    }
    showToast("جاري إنشاء PDF...", "info");
    try {
      const canvas = await html2canvas(area, { scale: 2, useCORS: true, backgroundColor: "#fff" });
      const imgData = canvas.toDataURL("image/png");
      const { jsPDF } = window.jspdf;
      const pdf  = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pW   = pdf.internal.pageSize.getWidth();
      const pH   = pdf.internal.pageSize.getHeight();
      const imgW = pW - 20;
      const imgH = (canvas.height * imgW) / canvas.width;
      const yOff = imgH > pH - 20 ? 5 : (pH - imgH) / 2;
      pdf.addImage(imgData, "PNG", 10, yOff, imgW, Math.min(imgH, pH - 20));
      const stuSel = document.getElementById("letterStudent");
      const stuName = stuSel?.selectedOptions[0]?.text?.split("—")[0]?.trim() || "كتاب_رسمي";
      const typeEl  = document.getElementById("letterType");
      const typeLbl = _LETTER_TYPES[typeEl?.value]?.label?.replace(/[^\u0621-\u064A\s]/g,"").trim() || "رسمي";
      pdf.save(`${stuName}_${typeLbl}.pdf`);
      showToast("تم تصدير PDF بنجاح ✅", "success");
    } catch (e) {
      showToast("فشل إنشاء PDF: " + e.message, "error");
    }
  }

  function printLetter() {
    const area = document.getElementById("officialLetterDoc");
    if (!area) { showToast("لا توجد معاينة — اختر النوع والطالب أولاً", "error"); return; }
    const win = window.open("", "_blank", "width=900,height=750");
    win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head>
      <meta charset="UTF-8">
      <title>كتاب رسمي</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'Cairo','Segoe UI',sans-serif; background:#fff; }
        .ltr-salute { text-align:center; font-weight:700; font-size:15px; margin-bottom:16px; }
        .ltr-name { font-size:17px; font-weight:800; }
        .ltr-para { line-height:2.3; font-size:14px; text-align:justify; margin-bottom:14px; }
        @media print {
          @page { margin: 15mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
      </head><body>
      ${area.outerHTML}
      <script>window.onload = () => { window.print(); setTimeout(() => window.close(), 500); }<\/script>
      </body></html>`);
    win.document.close();
  }

  /* ====================================================
     EXEMPTIONS PAGE - صفحة الإعفاءات
     ==================================================== */

  const GENERAL_EXEMPT_MIN    = 85;   // معدل سنوي 85 → إعفاء عام
  const INDIVIDUAL_EXEMPT_MIN = 90;   // سنوي مادة 90 → إعفاء فردي

  let _exemptMode = "general";  // "general" | "individual"

  // الثالث متوسط والثالث/السادس إعدادي امتحاناتهم وزارية — لا إعفاء
  function _isExemptEligible(cls) {
    if (!cls) return false;
    const n = cls.name || "";
    if (cls.level === "متوسطة"  && n.includes("الثالث")) return false;
    if (cls.level === "إعدادية" && (n.includes("الثالث") || n.includes("السادس"))) return false;
    return true;
  }

  function renderExemptions() {
    const year    = getCurrentYear();
    const classes = DB.getClasses();
    _exemptMode   = "general";

    return `
    <div class="page active" id="page-exemptions">
      <div class="page-header">
        <h2>📋 الإعفاءات — ${year}</h2>
        <div class="page-actions">
          <button class="btn-secondary" onclick="AdminUI.exportExemptionsExcel()">📊 Excel</button>
          <button class="btn-secondary" onclick="AdminUI.printExemptions()">🖨️ طباعة</button>
        </div>
      </div>

      <!-- فلاتر الصف والشعبة -->
      <div class="search-bar" style="margin-bottom:12px">
        <select class="filter-select" id="exClassFilter" onchange="AdminUI.filterExemptionSections()">
          <option value="">كل الصفوف</option>
          ${Object.entries(classes).filter(([,c]) => _isExemptEligible(c)).map(([cid,c]) =>
            `<option value="${cid}">${c.name}</option>`).join("")}
        </select>
        <select class="filter-select" id="exSecFilter" onchange="AdminUI.filterExemptions()">
          <option value="">كل الشعب</option>
        </select>
        <span class="chip blue" id="exCount" style="margin-right:auto"></span>
      </div>

      <!-- زرا التبديل -->
      <div class="exempt-mode-btns">
        <button id="btnExGeneral" class="exempt-mode-btn active"
          onclick="AdminUI.switchExemptMode('general')">
          🏅 الإعفاء العام
          <span class="exempt-mode-sub">معدل سنوي ${GENERAL_EXEMPT_MIN}% فأكثر</span>
        </button>
        <button id="btnExIndividual" class="exempt-mode-btn"
          onclick="AdminUI.switchExemptMode('individual')">
          📌 الإعفاء الفردي
          <span class="exempt-mode-sub">سنوي مادة ${INDIVIDUAL_EXEMPT_MIN}% فأكثر</span>
        </button>
      </div>

      <!-- منطقة النتائج -->
      <div id="exemptContent"></div>
    </div>`;
  }

  function switchExemptMode(mode) {
    _exemptMode = mode;
    document.getElementById("btnExGeneral")?.classList.toggle("active", mode === "general");
    document.getElementById("btnExIndividual")?.classList.toggle("active", mode === "individual");
    filterExemptions();
  }

  // حساب بيانات الإعفاء لمجموعة طلاب
  function _calcExemptData(classId, sectionId) {
    const year     = getCurrentYear();
    const subjects = DB.getSubjects();
    const allSubIds = Object.keys(subjects);
    let   students = Object.entries(DB.getStudents());

    if (classId)   students = students.filter(([,s]) => s.classId === classId);
    if (sectionId) students = students.filter(([,s]) => s.sectionId === sectionId);
    // استثناء طلاب الثالث متوسط والثالث/السادس إعدادي (امتحاناتهم وزارية)
    students = students.filter(([,s]) => _isExemptEligible(DB.getClass(s.classId)));

    const general    = [];
    const individual = [];
    const generalIds = new Set();

    for (const [sid, stu] of students) {
      const gradesObj = DB.getStudentGrades(year, sid) || {};
      // احسب السنوي لكل مادة
      const subGrades = {};
      let sum = 0, count = 0;
      for (const subId of allSubIds) {
        const bd = calcGradeBreakdown(gradesObj[subId] || {});
        subGrades[subId] = bd.annual;
        sum += bd.annual;
        count++;
      }
      const avg = count ? Math.round(sum / count) : 0;

      if (avg >= GENERAL_EXEMPT_MIN) {
        generalIds.add(sid);
        general.push({ sid, stu, subGrades, avg });
      }
    }

    // الإعفاء الفردي: فقط من لم يحصل على الإعفاء العام
    for (const [sid, stu] of students) {
      if (generalIds.has(sid)) continue;
      const gradesObj = DB.getStudentGrades(year, sid) || {};
      const qualSubs  = [];
      for (const subId of allSubIds) {
        const bd = calcGradeBreakdown(gradesObj[subId] || {});
        if (bd.annual >= INDIVIDUAL_EXEMPT_MIN) {
          qualSubs.push({ subId, annual: bd.annual });
        }
      }
      if (qualSubs.length) {
        individual.push({ sid, stu, qualSubs });
      }
    }

    return { general, individual, subjects };
  }

  function filterExemptionSections() {
    const classId = document.getElementById("exClassFilter")?.value;
    const secSel  = document.getElementById("exSecFilter");
    if (!secSel) return;
    const secs = classId ? DB.getSections(classId) : {};
    secSel.innerHTML = `<option value="">كل الشعب</option>` +
      Object.entries(secs).map(([sid,s]) =>
        `<option value="${sid}">${esc(s.name)}</option>`).join("");
    filterExemptions();
  }

  function filterExemptions() {
    const classId = document.getElementById("exClassFilter")?.value || "";
    const secId   = document.getElementById("exSecFilter")?.value   || "";
    const { general, individual, subjects } = _calcExemptData(classId, secId);
    const countEl = document.getElementById("exCount");
    const content = document.getElementById("exemptContent");
    if (!content) return;

    if (_exemptMode === "general") {
      if (countEl) countEl.textContent = `${general.length} طالب معفى عام`;
      content.innerHTML = _renderGeneralTable(general, subjects);
    } else {
      const totalSubs = individual.reduce((a, r) => a + r.qualSubs.length, 0);
      if (countEl) countEl.textContent = `${individual.length} طالب — ${totalSubs} مادة`;
      content.innerHTML = _renderIndividualTable(individual, subjects);
    }
  }

  function _renderGeneralTable(rows, subjects) {
    const subEntries = Object.entries(subjects);
    if (!rows.length) return `
      <div class="card">
        <div class="empty-state">
          <div class="empty-icon">🏅</div>
          <p>لا يوجد طلاب يستحقون الإعفاء العام</p>
          <p class="text-muted" style="font-size:13px">المعدل السنوي المطلوب: ${GENERAL_EXEMPT_MIN}% فأكثر</p>
        </div>
      </div>`;

    return `
    <div class="card exempt-info-banner general">
      <strong>🏅 الإعفاء العام</strong> — الطلاب الذين حقق معدلهم السنوي ${GENERAL_EXEMPT_MIN}% فأكثر
      يُعفَون من امتحانات آخر السنة في جميع المواد
    </div>
    <div class="card" style="overflow:hidden">
      <div class="table-wrapper">
        <table class="exempt-table">
          <thead>
            <tr>
              <th>#</th>
              <th>اسم الطالب</th>
              <th>الصف / الشعبة</th>
              ${subEntries.map(([,s]) => `<th class="text-center">${esc(s.name)}</th>`).join("")}
              <th class="text-center">المعدل السنوي</th>
              <th class="text-center">الحالة</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, i) => {
              const cls = DB.getClass(r.stu.classId);
              const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
              return `<tr>
                <td class="text-center text-muted">${i+1}</td>
                <td><strong>${esc(r.stu.name)}</strong></td>
                <td>${esc(cls?.name||"—")} ${esc(sec?.name||"")}</td>
                ${subEntries.map(([subId]) => {
                  const v = r.subGrades[subId] ?? 0;
                  const hi = v >= GENERAL_EXEMPT_MIN;
                  return `<td class="text-center${hi?" exempt-hi":""}"><strong>${v}</strong></td>`;
                }).join("")}
                <td class="text-center"><strong class="exempt-avg">${r.avg}%</strong></td>
                <td class="text-center"><span class="chip green">معفى عام ✓</span></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  function _renderIndividualTable(rows, subjects) {
    if (!rows.length) return `
      <div class="card">
        <div class="empty-state">
          <div class="empty-icon">📌</div>
          <p>لا يوجد طلاب يستحقون الإعفاء الفردي</p>
          <p class="text-muted" style="font-size:13px">السنوي المطلوب بالمادة: ${INDIVIDUAL_EXEMPT_MIN}% فأكثر</p>
        </div>
      </div>`;

    return `
    <div class="card exempt-info-banner individual">
      <strong>📌 الإعفاء الفردي</strong> — الطلاب الذين حقق سنويهم ${INDIVIDUAL_EXEMPT_MIN}% فأكثر في مادة معينة
      (مستثنى منهم الطلاب المعفيون إعفاءً عاماً)
    </div>
    <div class="card" style="overflow:hidden">
      <div class="table-wrapper">
        <table class="exempt-table">
          <thead>
            <tr>
              <th>#</th>
              <th>اسم الطالب</th>
              <th>الصف / الشعبة</th>
              <th>المواد المعفاة</th>
              <th class="text-center">عدد المواد</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r, i) => {
              const cls = DB.getClass(r.stu.classId);
              const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
              const subChips = r.qualSubs.map(q =>
                `<span class="chip blue" style="margin:2px 2px 2px 0">${esc(subjects[q.subId]?.name||q.subId)} <em style="opacity:.75">(${q.annual})</em></span>`
              ).join("");
              return `<tr>
                <td class="text-center text-muted">${i+1}</td>
                <td><strong>${esc(r.stu.name)}</strong></td>
                <td>${esc(cls?.name||"—")} ${esc(sec?.name||"")}</td>
                <td>${subChips}</td>
                <td class="text-center"><strong>${r.qualSubs.length}</strong></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  // دوال وهمية للتوافق (لم تعد تُستخدم)
  function showExemptionModal() {}
  function saveExemption() {}
  function deleteExemption() {}

  function exportExemptionsExcel() {
    if (typeof XLSX === "undefined") { showToast("مكتبة Excel لم تُحمَّل", "warning"); return; }
    const classId = document.getElementById("exClassFilter")?.value || "";
    const secId   = document.getElementById("exSecFilter")?.value   || "";
    const { general, individual, subjects } = _calcExemptData(classId, secId);
    const year    = getCurrentYear();
    const subEntries = Object.entries(subjects);
    const wb = XLSX.utils.book_new();

    // ورقة الإعفاء العام
    const hGen = ["#", "اسم الطالب", "الصف", "الشعبة",
      ...subEntries.map(([,s]) => s.name), "المعدل السنوي"];
    const rGen = general.map((r, i) => {
      const cls = DB.getClass(r.stu.classId);
      const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
      return [i+1, r.stu.name, cls?.name||"", sec?.name||"",
        ...subEntries.map(([subId]) => r.subGrades[subId] ?? 0), r.avg];
    });
    const wsGen = XLSX.utils.aoa_to_sheet([hGen, ...rGen]);
    XLSX.utils.book_append_sheet(wb, wsGen, `إعفاء عام`);

    // ورقة الإعفاء الفردي
    const hInd = ["#", "اسم الطالب", "الصف", "الشعبة", "المادة", "السنوي"];
    const rInd = [];
    individual.forEach((r, i) => {
      const cls = DB.getClass(r.stu.classId);
      const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
      r.qualSubs.forEach(q => {
        rInd.push([i+1, r.stu.name, cls?.name||"", sec?.name||"",
          subjects[q.subId]?.name||q.subId, q.annual]);
      });
    });
    const wsInd = XLSX.utils.aoa_to_sheet([hInd, ...rInd]);
    XLSX.utils.book_append_sheet(wb, wsInd, `إعفاء فردي`);

    XLSX.writeFile(wb, `الإعفاءات_${year}.xlsx`);
    showToast("تم تصدير ملف Excel بورقتين", "success");
  }

  function printExemptions() {
    const classId = document.getElementById("exClassFilter")?.value || "";
    const secId   = document.getElementById("exSecFilter")?.value   || "";
    const { general, individual, subjects } = _calcExemptData(classId, secId);
    const year    = getCurrentYear();
    const settings = DB.getSettings();
    const subEntries = Object.entries(subjects);
    const isGen = _exemptMode === "general";

    let tableHTML = "";
    if (isGen) {
      const subThs = subEntries.map(([,s]) => `<th>${esc(s.name)}</th>`).join("");
      const rows = general.map((r, i) => {
        const cls = DB.getClass(r.stu.classId);
        const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
        return `<tr>
          <td>${i+1}</td><td>${esc(r.stu.name)}</td>
          <td>${esc(cls?.name||"")} ${esc(sec?.name||"")}</td>
          ${subEntries.map(([sid]) => `<td>${r.subGrades[sid]??0}</td>`).join("")}
          <td><strong>${r.avg}%</strong></td>
          <td><span style="color:green;font-weight:bold">معفى عام ✓</span></td>
        </tr>`;
      }).join("");
      tableHTML = `<table>
        <thead><tr><th>#</th><th>اسم الطالب</th><th>الصف/الشعبة</th>${subThs}<th>المعدل</th><th>الحالة</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='99' style='text-align:center;color:#999'>لا يوجد طلاب</td></tr>"}</tbody>
      </table>`;
    } else {
      const rows = individual.map((r, i) => {
        const cls = DB.getClass(r.stu.classId);
        const sec = cls ? DB.getSection(r.stu.classId, r.stu.sectionId) : null;
        return r.qualSubs.map((q, j) =>
          `<tr>
            ${j===0 ? `<td rowspan="${r.qualSubs.length}">${i+1}</td>
                       <td rowspan="${r.qualSubs.length}">${esc(r.stu.name)}</td>
                       <td rowspan="${r.qualSubs.length}">${esc(cls?.name||"")} ${esc(sec?.name||"")}</td>` : ""}
            <td>${esc(subjects[q.subId]?.name||q.subId)}</td><td>${q.annual}</td>
          </tr>`
        ).join("");
      }).join("");
      tableHTML = `<table>
        <thead><tr><th>#</th><th>اسم الطالب</th><th>الصف/الشعبة</th><th>المادة</th><th>السنوي</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='5' style='text-align:center;color:#999'>لا يوجد طلاب</td></tr>"}</tbody>
      </table>`;
    }

    const win = window.open("", "_blank");
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head>
      <meta charset="UTF-8">
      <title>${isGen?"الإعفاء العام":"الإعفاء الفردي"}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700&display=swap');
        *{margin:0;padding:0;box-sizing:border-box}
        body{font-family:'Cairo',sans-serif;padding:20px;font-size:12px}
        h2{text-align:center;margin-bottom:4px;font-size:15px}
        .sub{text-align:center;color:#666;margin-bottom:14px;font-size:11px}
        table{width:100%;border-collapse:collapse}
        th{background:#1a56db;color:#fff;padding:7px;font-size:11px}
        td{padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:center}
        td:nth-child(2){text-align:right}
        tr:nth-child(even){background:#f8fafc}
        @media print{@page{margin:10mm}}
      </style></head><body>
      <h2>${esc(settings.schoolName || "المدرسة")}</h2>
      <div class="sub">${isGen ? `قائمة الإعفاء العام (معدل ${GENERAL_EXEMPT_MIN}% فأكثر)` : `قائمة الإعفاء الفردي (سنوي مادة ${INDIVIDUAL_EXEMPT_MIN}% فأكثر)`} — السنة الدراسية ${year}</div>
      ${tableHTML}
      <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500)}<\/script>
    </body></html>`);
    win.document.close();
  }

  /* ====================================================
     GRADUATES PAGE - صفحة الخريجين
     ==================================================== */
  function renderGraduates() {
    const all   = DB.getGraduates();
    const years = Object.keys(all).sort().reverse();

    return `
    <div class="page active" id="page-graduates">
      <div class="page-header">
        <h2>🎓 الخريجون</h2>
        <button class="btn-secondary" onclick="AdminUI.exportGraduatesExcel()">📊 تصدير Excel</button>
      </div>

      ${!years.length ? `
        <div class="empty-state">
          <div class="empty-icon">🎓</div>
          <p>لا يوجد خريجون بعد</p>
          <div class="text-muted text-sm" style="margin-top:8px">
            عند تنفيذ الترحيل السنوي واختيار "تخرّج" لصف، يُحفظ الطلاب هنا تلقائياً
          </div>
        </div>` : `

      <div class="search-bar" style="margin-bottom:16px">
        <select class="filter-select" id="gradYearSel"
          onchange="AdminUI.loadGraduatesYear()" style="min-width:180px">
          <option value="">اختر السنة الدراسية...</option>
          ${years.map(y => {
            const d = all[y];
            const total = Object.values(d.sections||{}).reduce((s,sec)=>s+sec.students.length,0);
            return `<option value="${y}">${y} — ${total} خريج</option>`;
          }).join("")}
        </select>
        <span id="gradSummary" class="chip blue hidden"></span>
      </div>

      <div id="gradContainer">
        <div class="empty-state"><div class="empty-icon">📅</div><p>اختر السنة الدراسية</p></div>
      </div>`}

    </div>`;
  }

  function loadGraduatesYear() {
    const year      = document.getElementById("gradYearSel")?.value;
    const container = document.getElementById("gradContainer");
    if (!container) return;
    if (!year) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">📅</div><p>اختر السنة الدراسية</p></div>`;
      return;
    }

    const data = DB.getGraduates()[year];
    if (!data) return;

    const sections  = Object.values(data.sections || {});
    const subjects  = data.subjects || [];
    const totalAll  = sections.reduce((s, sec) => s + sec.students.length, 0);

    // تحديث الـ summary
    const sumEl = document.getElementById("gradSummary");
    if (sumEl) { sumEl.textContent = `${totalAll} خريج · ${sections.length} شعبة`; sumEl.classList.remove("hidden"); }

    if (!sections.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">🎓</div><p>لا توجد بيانات لهذه السنة</p></div>`;
      return;
    }

    container.innerHTML = sections.map((sec, si) => {
      const levelChip = sec.classLevel === "إعدادية"
        ? `<span class="chip purple">${sec.classLevel}</span>`
        : `<span class="chip blue">${sec.classLevel}</span>`;

      const subHeaders = subjects.map(s => `<th class="text-center" style="min-width:68px;font-size:11px">${esc(s)}</th>`).join("");

      const rows = sec.students.map((s, i) => {
        const subCells = subjects.map(subName =>
          `<td class="text-center" style="font-size:12px">
            <span class="calc-badge ${(s.subjectGrades?.[subName]||0)>=50?'calc-pass':'calc-fail'}" style="font-size:11px">
              ${s.subjectGrades?.[subName] ?? "—"}
            </span>
          </td>`
        ).join("");
        return `<tr>
          <td class="text-center text-muted">${i+1}</td>
          <td><strong>${esc(s.name)}</strong></td>
          <td class="text-center">${s.gender || "—"}</td>
          <td class="text-center" style="white-space:nowrap">${formatDate(s.birthDate)}</td>
          ${subCells}
          <td class="text-center">
            <span class="calc-badge annual-badge ${s.average>=50?'calc-pass':'calc-fail'}" style="font-size:12px">${s.average}</span>
          </td>
          <td class="text-center">
            <span class="chip ${s.pass?'green':'red'}">${s.pass?'ناجح':'راسب'}</span>
          </td>
        </tr>`;
      }).join("");

      return `
      <div class="card grad-sec-card" style="margin-bottom:16px">
        <div class="card-header">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="font-size:20px">🎓</span>
            <h3 style="margin:0">${esc(sec.className)} — شعبة ${esc(sec.sectionName)}</h3>
            ${levelChip}
            <span class="chip gray">${sec.students.length} خريج</span>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="grad-table">
            <thead>
              <tr>
                <th style="min-width:36px">#</th>
                <th style="min-width:140px">اسم الطالب</th>
                <th class="text-center" style="min-width:60px">الجنس</th>
                <th class="text-center" style="min-width:100px">تاريخ الميلاد</th>
                ${subHeaders}
                <th class="text-center" style="min-width:68px">المعدل</th>
                <th class="text-center" style="min-width:68px">النتيجة</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
    }).join("");
  }

  function exportGraduatesExcel() {
    const year = document.getElementById("gradYearSel")?.value;
    if (!year) { showToast("اختر السنة الدراسية أولاً", "warning"); return; }
    if (typeof XLSX === "undefined") { showToast("مكتبة Excel لم تُحمَّل بعد، حاول مجدداً", "warning"); return; }

    const data    = DB.getGraduates()[year];
    if (!data)    { showToast("لا توجد بيانات", "warning"); return; }

    const subjects = data.subjects || [];
    const wb = XLSX.utils.book_new();

    Object.values(data.sections || {}).forEach(sec => {
      const header = ["#", "اسم الطالب", "الجنس", "تاريخ الميلاد",
        ...subjects, "المعدل", "النتيجة"];
      const rows = sec.students.map((s, i) => [
        i + 1, s.name, s.gender || "", s.birthDate || "",
        ...subjects.map(sub => s.subjectGrades?.[sub] ?? ""),
        s.average, s.pass ? "ناجح" : "راسب"
      ]);
      const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
      const sheetName = `${sec.className} ${sec.sectionName}`.slice(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    XLSX.writeFile(wb, `خريجون_${year}.xlsx`);
    showToast("تم تصدير ملف Excel", "success");
  }

  /* ====================================================
     DASHBOARD SEARCH - بحث سريع في الصفحة الرئيسية
     ==================================================== */
  function runDashSearch() {
    const q       = (document.getElementById("dashSearch")?.value || "").trim().toLowerCase();
    const classId = document.getElementById("dashClassFilter")?.value || "";
    const secId   = document.getElementById("dashSectionFilter")?.value || "";
    const results = document.getElementById("dashSearchResults");
    if (!results) return;

    if (!q && !classId && !secId) { results.classList.add("hidden"); return; }

    const users = DB.getUsers();
    let students = Object.entries(DB.getStudents());

    if (classId) students = students.filter(([,s]) => s.classId === classId);
    if (secId)   students = students.filter(([,s]) => s.sectionId === secId);

    if (q) {
      students = students.filter(([id, s]) => {
        if (s.name.toLowerCase().includes(q)) return true;
        if (id.toLowerCase().includes(q)) return true;
        const parent = users[s.parentUID];
        if (parent?.name?.toLowerCase().includes(q)) return true;
        return false;
      });
    }

    if (!students.length) {
      results.innerHTML = `<div class="dsr-empty">لا توجد نتائج</div>`;
      results.classList.remove("hidden");
      return;
    }

    const year    = getCurrentYear();
    const grades  = DB.getGrades(year);
    const subjects = DB.getSubjects();
    const subKeys  = Object.keys(subjects);

    const shown = students.slice(0, 8);
    results.innerHTML = shown.map(([id, s]) => {
      const cls = DB.getClass(s.classId);
      const sec = cls ? DB.getSection(s.classId, s.sectionId) : null;
      const stuGrades = grades[id] || {};
      const totals = subKeys.map(k => calcTotal(stuGrades[k] || {}));
      const avg = totals.length ? Math.round(totals.reduce((a,b) => a+b, 0) / totals.length) : 0;
      const hasG = Object.keys(stuGrades).length > 0;
      return `
      <div class="dsr-item" onclick="document.getElementById('dashSearchResults').classList.add('hidden');AdminUI.viewStudentReport('${id}')">
        <div class="dsr-avatar">${esc(s.name.charAt(0))}</div>
        <div class="dsr-info">
          <div class="dsr-name">${esc(s.name)}</div>
          <div class="dsr-meta">${esc(cls?.name || '—')}${sec ? ' · ' + esc(sec.name) : ''}</div>
        </div>
        <span class="chip ${hasG ? (avg>=50?'green':'red') : 'gray'} dsr-avg">${hasG ? avg : '—'}</span>
      </div>`;
    }).join("") +
    (students.length > 8 ? `<div class="dsr-more">و ${students.length - 8} نتيجة أخرى — دقّق الفلتر لتضييق البحث</div>` : "");

    results.classList.remove("hidden");
  }

  function loadDashSections() {
    const classId = document.getElementById("dashClassFilter")?.value;
    const secSel  = document.getElementById("dashSectionFilter");
    if (!secSel) return;
    const secs = classId ? DB.getSections(classId) : {};
    secSel.innerHTML = `<option value="">كل الشعب</option>` +
      Object.entries(secs).map(([sid,s]) =>
        `<option value="${sid}">${esc(s.name)}</option>`).join("");
    runDashSearch();
  }

  let _voiceRec   = null;
  let _micStream  = null;   // نبقيه مفتوحاً حتى لا يُطلب الإذن في كل مرة

  async function startVoiceSearch() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast("المتصفح لا يدعم البحث الصوتي", "warning"); return; }

    // إيقاف إذا كان يعمل
    if (_voiceRec) { try { _voiceRec.abort(); } catch(e){} _voiceRec = null; return; }

    // طلب إذن الميكروفون مرة واحدة فقط والاحتفاظ بالـ stream
    if (!_micStream) {
      try {
        _micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch(e) {
        showToast("تعذّر الوصول للميكروفون — تحقق من إعدادات المتصفح", "error");
        return;
      }
    }

    const micBtn = document.getElementById("dashMicBtn");
    _voiceRec = new SR();
    _voiceRec.lang = "ar-IQ";
    _voiceRec.interimResults = false;
    _voiceRec.maxAlternatives = 1;

    _voiceRec.onstart = () => {
      if (micBtn) { micBtn.textContent = "🔴"; micBtn.classList.add("mic-listening"); }
    };
    _voiceRec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      const inp  = document.getElementById("dashSearch");
      if (inp) inp.value = text;
      runDashSearch();
    };
    _voiceRec.onend = () => {
      if (micBtn) { micBtn.textContent = "🎤"; micBtn.classList.remove("mic-listening"); }
      _voiceRec = null;
    };
    _voiceRec.onerror = () => {
      if (micBtn) { micBtn.textContent = "🎤"; micBtn.classList.remove("mic-listening"); }
      _voiceRec = null;
      showToast("تعذّر التعرف على الصوت، حاول مجدداً", "warning");
    };
    _voiceRec.start();
  }

  /* ====================================================
     GRADE LOCKS MANAGEMENT - إدارة قفل الدرجات
     ==================================================== */
  function showGradeLocksModal() {
    const locks    = DB.getGradeLocks();
    const entries  = Object.entries(locks);
    const year     = getCurrentYear();
    const subjects = DB.getSubjects();
    const classes  = DB.getClasses();
    const FIELD_LABELS = { monthly1:"شهري 1", monthly2:"شهري 2", midterm:"نصف السنة", monthly3:"شهري 3", monthly4:"شهري 4", endOfYear:"آخر السنة" };

    const yearEntries = entries.filter(([k]) => k.startsWith(year + "||"));

    if (!yearEntries.length) {
      openModal("🔓 إدارة قفل الدرجات", `
        <div class="empty-state" style="padding:30px 0">
          <div class="empty-icon">🔓</div><p>لا توجد درجات مقفولة حالياً</p>
        </div>`, [{ label:"إغلاق", cls:"btn-secondary", action:"closeModalForce()" }]);
      return;
    }

    let html = "";
    for (const [key, lock] of yearEntries) {
      const [, sectionId, subjectId] = key.split("||");
      let secLabel = sectionId;
      for (const [cid, cls] of Object.entries(classes)) {
        const secs = DB.getSections(cid);
        if (secs[sectionId]) { secLabel = `${esc(cls.name)} — ${esc(secs[sectionId].name)}`; break; }
      }
      const subLabel = subjects[subjectId]?.name || subjectId;
      const stuEntries = Object.entries(lock.students || {});
      if (!stuEntries.length) continue;

      html += `
        <div class="lock-group-header">
          <strong>📚 ${esc(subLabel)}</strong> &nbsp;|&nbsp; 🏫 ${esc(secLabel)}
          &nbsp;|&nbsp; 👨‍🏫 ${esc(lock.teacherName||"")}
          <button class="btn-icon danger" style="float:left" onclick="AdminUI._unlockAll('${key}')">🔓 فتح الكل</button>
        </div>
        <table class="lock-stu-table">
          <thead><tr>
            <th>اسم الطالب</th><th>الحقول المقفولة</th><th>تاريخ القفل</th><th></th>
          </tr></thead><tbody>`;

      for (const [sid, stuLock] of stuEntries) {
        const stu = DB.getStudent(sid);
        const chips = (stuLock.fields||[]).map(f =>
          `<span class="chip orange sm" style="margin:2px">${FIELD_LABELS[f]||f}
             <button onclick="AdminUI._unlockStuField('${key}','${sid}','${f}')"
               style="background:none;border:none;cursor:pointer;color:inherit;padding:0 0 0 4px;font-size:11px" title="فتح هذا الحقل">✕</button>
           </span>`).join("");
        const at = stuLock.lockedAt ? new Date(stuLock.lockedAt).toLocaleDateString("ar-IQ") : "—";
        html += `<tr>
          <td><strong>${esc(stu?.name||sid)}</strong></td>
          <td>${chips}</td>
          <td style="white-space:nowrap;color:#666">${at}</td>
          <td><button class="btn-icon danger" onclick="AdminUI._unlockStu('${key}','${sid}')" title="فتح هذا الطالب">🔓</button></td>
        </tr>`;
      }
      html += `</tbody></table>`;
    }

    openModal("🔓 إدارة قفل الدرجات", `
      <p class="text-muted" style="font-size:13px;margin-bottom:12px">
        اضغط ✕ لفتح حقل محدد، أو 🔓 لفتح طالب كامل، أو "فتح الكل" لفتح كل الشعبة/المادة
      </p>
      <div style="max-height:420px;overflow-y:auto">${html}</div>`,
      [{ label:"إغلاق", cls:"btn-secondary", action:"closeModalForce()" }], "lg");
  }

  function _unlockStuField(key, studentId, field) {
    const [year, sectionId, subjectId] = key.split("||");
    DB.unlockStudentFields(year, sectionId, subjectId, studentId, [field]);
    showToast("تم فتح الحقل للطالب", "success");
    showGradeLocksModal();
  }

  function _unlockStu(key, studentId) {
    const [year, sectionId, subjectId] = key.split("||");
    DB.unlockStudentFields(year, sectionId, subjectId, studentId, []);
    showToast("تم فتح درجات الطالب بالكامل", "success");
    showGradeLocksModal();
  }

  function _unlockAll(key) {
    const [year, sectionId, subjectId] = key.split("||");
    confirmAction("هل تريد فتح جميع طلاب هذه الشعبة/المادة؟ سيتمكن المدرس من التعديل مجدداً.", () => {
      DB.unlockSectionSubject(year, sectionId, subjectId);
      showToast("تم فتح كل الطلاب", "success");
      showGradeLocksModal();
    });
  }

  function _unlockField() {}   // للتوافق

  /* ====================================================
     VIOLATIONS - سجل المخالفات والسلوك
     ==================================================== */
  function renderViolations() {
    const classes = DB.getClasses();
    const allVio  = DB.getViolations();
    let total = 0, severe = 0, thisMonth = 0;
    const mm = todayStr().slice(0,7);
    Object.values(allVio).forEach(svio =>
      Object.values(svio).forEach(v => {
        total++;
        if (v.severity === "high") severe++;
        if ((v.date||"").startsWith(mm)) thisMonth++;
      })
    );
    const _vcu = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isAdmin = _vcu?.role === ROLES.ADMIN;
    const classOpts = Object.entries(classes)
      .map(([id,c])=>`<option value="${id}">${c.name}</option>`).join("");
    const typeOpts  = VIOLATION_TYPES.map(t=>`<option value="${t}">${t}</option>`).join("");
    const sevOpts   = Object.entries(VIOLATION_SEV).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("");

    return `
    <div class="page active" id="page-violations">
      <div class="page-header">
        <h2>⚠ سجل المخالفات والسلوك</h2>
        ${isAdmin ? `<button class="btn-secondary btn-sm" onclick="AdminUI._exportViolationsExcel()">📊 Excel</button>` : ""}
      </div>

      <!-- الإحصائيات -->
      <div class="stats-grid" style="margin-bottom:16px">
        <div class="stat-card"><div class="stat-icon">📋</div><div class="stat-value">${total}</div><div class="stat-label">إجمالي</div></div>
        <div class="stat-card red"><div class="stat-icon">🚨</div><div class="stat-value">${severe}</div><div class="stat-label">شديدة</div></div>
        <div class="stat-card blue"><div class="stat-icon">📅</div><div class="stat-value">${thisMonth}</div><div class="stat-label">هذا الشهر</div></div>
      </div>

      ${isAdmin ? `
      <!-- نموذج تسجيل مخالفة -->
      <div class="card" style="margin-bottom:16px;border-right:4px solid #dc2626">
        <div class="card-header" style="cursor:pointer" onclick="AdminUI._toggleVioForm()">
          <h3 style="color:#dc2626">➕ تسجيل مخالفة جديدة</h3>
          <span id="vioFormToggle" style="font-size:18px">▼</span>
        </div>
        <div class="card-body" id="vioFormBody">
          <!-- الخطوة 1: اختيار الطالب -->
          <div class="form-row" style="align-items:flex-end">
            <div class="form-group" style="flex:1">
              <label>① الصف</label>
              <select class="form-control" id="vioFCls" onchange="AdminUI._vioFLoadSections()">
                <option value="">اختر الصف...</option>
                ${classOpts}
              </select>
            </div>
            <div class="form-group" style="flex:1">
              <label>② الشعبة</label>
              <select class="form-control" id="vioFSec" onchange="AdminUI._vioFLoadStudents()">
                <option value="">اختر الشعبة...</option>
              </select>
            </div>
            <div class="form-group" style="flex:1">
              <label>③ الطالب</label>
              <select class="form-control" id="vioFStu">
                <option value="">اختر الطالب...</option>
              </select>
            </div>
          </div>
          <!-- الخطوة 2: تفاصيل المخالفة -->
          <div class="form-row" style="align-items:flex-end">
            <div class="form-group" style="flex:2">
              <label>نوع المخالفة</label>
              <select class="form-control" id="vioFType">${typeOpts}</select>
            </div>
            <div class="form-group" style="flex:1">
              <label>الدرجة</label>
              <select class="form-control" id="vioFSev">${sevOpts}</select>
            </div>
            <div class="form-group" style="flex:1">
              <label>التاريخ</label>
              <input type="date" class="form-control" id="vioFDate" value="${todayStr()}">
            </div>
          </div>
          <div class="form-group">
            <label>الوصف / التفاصيل</label>
            <textarea class="form-control" id="vioFDesc" rows="2"
                      placeholder="تفاصيل المخالفة (اختياري)..."></textarea>
          </div>
          <div style="display:flex;align-items:center;gap:20px;margin-top:10px;flex-wrap:wrap">
            <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:14px">
              <input type="checkbox" id="vioFNotify" style="width:16px;height:16px">
              إرسال إشعار لولي الأمر
            </label>
            <button class="btn-primary" style="background:#dc2626;border-color:#dc2626"
                    onclick="AdminUI._saveViolationForm()">
              💾 تسجيل المخالفة
            </button>
          </div>
        </div>
      </div>` : ""}

      <!-- فلاتر وجدول المخالفات -->
      <div class="search-bar">
        <input type="text" class="search-input" id="vioSearch"
               placeholder="🔍 بحث باسم الطالب..." oninput="AdminUI._loadVioTable()">
        <select class="filter-select" id="vioClassSel" onchange="AdminUI._loadVioClassChange()">
          <option value="">كل الصفوف</option>
          ${classOpts}
        </select>
        <select class="filter-select" id="vioSecSel" onchange="AdminUI._loadVioTable()">
          <option value="">كل الشعب</option>
        </select>
        <select class="filter-select" id="vioTypeSel" onchange="AdminUI._loadVioTable()">
          <option value="">كل الأنواع</option>
          ${typeOpts}
        </select>
        <select class="filter-select" id="vioSevSel" onchange="AdminUI._loadVioTable()">
          <option value="">كل الدرجات</option>
          ${sevOpts}
        </select>
      </div>
      <div id="vioContainer"></div>
    </div>`;
  }

  /* --- قوائم النموذج المضمّن في الصفحة --- */
  function _vioFLoadSections() {
    const cid  = document.getElementById("vioFCls")?.value;
    const sel  = document.getElementById("vioFSec");
    const stu  = document.getElementById("vioFStu");
    if (!sel) return;
    const secs = cid ? Object.entries(DB.getSections(cid)) : [];
    sel.innerHTML = `<option value="">اختر الشعبة...</option>` +
      secs.map(([id,s]) => `<option value="${id}">${esc(s.name)}</option>`).join("");
    if (stu) stu.innerHTML = `<option value="">اختر الطالب...</option>`;
  }

  function _vioFLoadStudents() {
    const sid = document.getElementById("vioFSec")?.value;
    const sel = document.getElementById("vioFStu");
    if (!sel) return;
    const students = sid ? DB.getStudentsBySection(sid) : [];
    sel.innerHTML = `<option value="">اختر الطالب...</option>` +
      students
        .sort((a,b) => a.name.localeCompare(b.name,"ar"))
        .map(s => `<option value="${s.id}">${esc(s.name)}</option>`)
        .join("");
  }

  async function _saveViolationForm() {
    const stuId  = document.getElementById("vioFStu")?.value;
    const type   = document.getElementById("vioFType")?.value;
    const sev    = document.getElementById("vioFSev")?.value;
    const date   = document.getElementById("vioFDate")?.value;
    const desc   = (document.getElementById("vioFDesc")?.value || "").trim();
    const notify = document.getElementById("vioFNotify")?.checked;
    if (!stuId) { showToast("اختر الطالب أولاً", "warning"); return; }
    const user = Auth.currentUser();
    const vio  = { type, severity: sev, description: desc, date,
                   recordedBy: user?.name||"", recordedByUid: user?.uid||"",
                   notifiedParent: false, createdAt: new Date().toISOString() };
    await DB.saveViolation(stuId, vio);
    if (notify) await _notifyViolationParent(stuId, null, vio);
    // إعادة تعيين النموذج
    ["vioFCls","vioFSec","vioFStu","vioFDesc"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    const fSec = document.getElementById("vioFSec");
    if (fSec) fSec.innerHTML = `<option value="">اختر الشعبة...</option>`;
    const fStu = document.getElementById("vioFStu");
    if (fStu) fStu.innerHTML = `<option value="">اختر الطالب...</option>`;
    const fDate = document.getElementById("vioFDate");
    if (fDate) fDate.value = todayStr();
    const fNotify = document.getElementById("vioFNotify");
    if (fNotify) fNotify.checked = false;
    showToast("✅ تم تسجيل المخالفة", "success");
    _loadVioTable();
  }

  function _toggleVioForm() {
    const body   = document.getElementById("vioFormBody");
    const toggle = document.getElementById("vioFormToggle");
    if (!body) return;
    const hidden = body.style.display === "none";
    body.style.display   = hidden ? "" : "none";
    if (toggle) toggle.textContent = hidden ? "▼" : "▶";
  }

  /* --- فلتر الصف في جدول المخالفات --- */
  function _loadVioClassChange() {
    const cid = document.getElementById("vioClassSel")?.value;
    const sel = document.getElementById("vioSecSel");
    if (!sel) return;
    const secs = cid ? Object.entries(DB.getSections(cid)) : [];
    sel.innerHTML = `<option value="">كل الشعب</option>` +
      secs.map(([id,s]) => `<option value="${id}">${esc(s.name)}</option>`).join("");
    _loadVioTable();
  }

  function _loadVioTable() {
    const container = document.getElementById("vioContainer");
    if (!container) return;
    const q       = (document.getElementById("vioSearch")?.value||"").trim();
    const secId   = document.getElementById("vioSecSel")?.value||"";
    const type    = document.getElementById("vioTypeSel")?.value||"";
    const sev     = document.getElementById("vioSevSel")?.value||"";
    const classId = document.getElementById("vioClassSel")?.value||"";

    const students  = DB.getStudents();
    const classes   = DB.getClasses();
    const allVio    = DB.getViolations();
    const _vtcu = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isAdmin   = _vtcu?.role === ROLES.ADMIN;

    // جمع كل المخالفات مع بيانات الطالب
    let rows = [];
    Object.entries(allVio).forEach(([sid, svio]) => {
      const stu = students[sid];
      if (!stu) return;
      if (q && !stu.name.includes(q)) return;
      if (secId && stu.sectionId !== secId) return;
      if (classId && stu.classId !== classId) return;
      Object.values(svio).forEach(v => {
        if (type && v.type !== type) return;
        if (sev  && v.severity !== sev) return;
        const cls = DB.getClass(stu.classId);
        const sec = cls ? DB.getSection(stu.classId, stu.sectionId) : null;
        rows.push({ ...v, stuName: stu.name, stuId: sid,
          location: `${cls?.name||"—"} / ${sec?.name||"—"}` });
      });
    });

    rows.sort((a,b) => (b.date||"") > (a.date||"") ? 1 : -1);

    if (!rows.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><p>لا توجد مخالفات مسجّلة</p></div>`;
      return;
    }

    const tbody = rows.map((r,i) => {
      const sevInfo = VIOLATION_SEV[r.severity] || VIOLATION_SEV.low;
      const sevBadge = `<span style="background:${sevInfo.bg};color:${sevInfo.color};padding:2px 8px;border-radius:12px;font-size:12px;font-weight:700">${sevInfo.label}</span>`;
      const notif = r.notifiedParent
        ? `<span class="chip green" style="font-size:11px">تم الإشعار</span>`
        : (isAdmin ? `<button class="btn-secondary btn-xs" onclick="AdminUI._notifyViolationParent('${r.stuId}','${r.id}')">إشعار ولي الأمر</button>` : "—");
      return `<tr>
        <td style="text-align:center">${i+1}</td>
        <td><b>${esc(r.stuName)}</b></td>
        <td>${esc(r.location)}</td>
        <td>${esc(r.type||"")}</td>
        <td>${sevBadge}</td>
        <td>${esc(r.description||"—")}</td>
        <td style="white-space:nowrap">${formatDate(r.date)}</td>
        <td>${esc(r.recordedBy||"—")}</td>
        <td>${notif}</td>
        ${isAdmin ? `<td><button class="btn-danger btn-xs" onclick="AdminUI._deleteViolation('${r.stuId}','${r.id}')">🗑</button></td>` : "<td></td>"}
      </tr>`;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>${rows.length} مخالفة</h3>
          ${isAdmin ? `<button class="btn-secondary btn-sm" onclick="AdminUI._exportViolationsExcel()">📊 Excel</button>` : ""}
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead><tr>
              <th>#</th><th>الطالب</th><th>الصف/الشعبة</th><th>النوع</th>
              <th>الدرجة</th><th>الوصف</th><th>التاريخ</th><th>سجّلها</th><th>ولي الأمر</th><th></th>
            </tr></thead>
            <tbody>${tbody}</tbody>
          </table>
        </div>
      </div>`;
  }

  function showAddViolationModal(preStudentId) {
    // بناء قائمة الطلاب مجمّعة حسب الصف / الشعبة
    const classes  = DB.getClasses();
    const students = DB.getStudents();
    const secNames = {};
    Object.entries(classes).forEach(([, cls]) =>
      Object.entries(cls.sections || {}).forEach(([sid, sec]) => {
        secNames[sid] = `${esc(cls.name)} — ${esc(sec.name)}`;
      })
    );
    const bySection = {};
    Object.entries(students).forEach(([id, stu]) => {
      const grp = secNames[stu.sectionId] || "غير محدد";
      if (!bySection[grp]) bySection[grp] = [];
      bySection[grp].push({ id, name: stu.name });
    });
    const stuOpts = Object.entries(bySection)
      .sort(([a], [b]) => a.localeCompare(b, "ar"))
      .map(([grp, stus]) =>
        `<optgroup label="${grp}">` +
        stus.sort((a,b)=>a.name.localeCompare(b.name,"ar"))
            .map(s => `<option value="${s.id}" ${s.id===preStudentId?"selected":""}>${esc(s.name)}</option>`)
            .join("") +
        `</optgroup>`
      ).join("");

    openModal("⚠ تسجيل مخالفة / ملاحظة سلوكية", `
      <div class="form-group">
        <label>الطالب</label>
        <select class="form-control" id="vioMStu">
          <option value="">اختر الطالب...</option>
          ${stuOpts}
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>نوع المخالفة</label>
          <select class="form-control" id="vioMType">
            ${VIOLATION_TYPES.map(t=>`<option value="${t}">${t}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>الدرجة</label>
          <select class="form-control" id="vioMSev">
            ${Object.entries(VIOLATION_SEV).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>التاريخ</label>
          <input type="date" class="form-control" id="vioMDate" value="${todayStr()}">
        </div>
      </div>
      <div class="form-group">
        <label>الوصف / التفاصيل</label>
        <textarea class="form-control" id="vioMDesc" rows="3" placeholder="اكتب تفاصيل المخالفة..."></textarea>
      </div>
      <div class="form-group" style="display:flex;align-items:center;gap:8px">
        <input type="checkbox" id="vioMNotify" style="width:18px;height:18px">
        <label for="vioMNotify" style="margin:0;cursor:pointer">إرسال إشعار لولي الأمر فوراً</label>
      </div>
    `, [
      { label:"💾 حفظ", cls:"btn-primary",   action:"AdminUI._saveViolation()" },
      { label:"إلغاء",  cls:"btn-secondary", action:"closeModalForce()" }
    ]);
  }

  async function _saveViolation() {
    const stuId   = document.getElementById("vioMStu")?.value;
    const type    = document.getElementById("vioMType")?.value;
    const sev     = document.getElementById("vioMSev")?.value;
    const date    = document.getElementById("vioMDate")?.value;
    const desc    = document.getElementById("vioMDesc")?.value.trim();
    const notify  = document.getElementById("vioMNotify")?.checked;
    if (!stuId) { showToast("اختر الطالب", "warning"); return; }
    const user = Auth.currentUser();
    const vio  = { type, severity: sev, description: desc, date, recordedBy: user?.name||"", recordedByUid: user?.uid||"", notifiedParent: false, createdAt: new Date().toISOString() };
    await DB.saveViolation(stuId, vio);
    if (notify) await _notifyViolationParent(stuId, null, vio);
    closeModalForce();
    showToast("تم تسجيل المخالفة", "success");
    _loadVioTable();
  }

  function _deleteViolation(stuId, vioId) {
    confirmAction("حذف هذه المخالفة؟", () => {
      DB.deleteViolation(stuId, vioId);
      showToast("تم الحذف", "success");
      _loadVioTable();
    });
  }

  async function _notifyViolationParent(stuId, vioId, vioData) {
    const stu = DB.getStudent(stuId);
    if (!stu?.parentUID) { showToast("لا يوجد حساب ولي أمر لهذا الطالب", "warning"); return; }
    const vio = vioData || Object.values(DB.getViolations(stuId)).find(v=>v.id===vioId);
    if (!vio) return;
    const msg = `تنبيه: تم تسجيل مخالفة على ابنك/ابنتك ${stu.name} بتاريخ ${formatDate(vio.date)} — النوع: ${vio.type}${vio.description?" | "+vio.description:""}`;
    await DB.sendNotif(stu.parentUID, msg);
    if (vioId) {
      const raw = JSON.parse(localStorage.getItem("sms_violations")||"{}");
      if (raw[stuId]?.[vioId]) { raw[stuId][vioId].notifiedParent = true; localStorage.setItem("sms_violations", JSON.stringify(raw)); }
    }
    showToast("تم إرسال الإشعار لولي الأمر", "success");
    _loadVioTable();
  }

  function _exportViolationsExcel() {
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل", "warning"); return; }
    const students  = DB.getStudents();
    const allVio    = DB.getViolations();
    const classes   = DB.getClasses();
    const rows      = [["#","الطالب","الصف","الشعبة","النوع","الدرجة","الوصف","التاريخ","سجّلها","ولي الأمر أُبلغ"]];
    let i = 1;
    Object.entries(allVio).forEach(([sid, svio]) => {
      const stu = students[sid]; if (!stu) return;
      const cls = DB.getClass(stu.classId);
      const sec = cls ? DB.getSection(stu.classId, stu.sectionId) : null;
      Object.values(svio).forEach(v => {
        rows.push([i++, stu.name, cls?.name||"", sec?.name||"", v.type||"",
          VIOLATION_SEV[v.severity]?.label||"", v.description||"",
          v.date||"", v.recordedBy||"", v.notifiedParent?"نعم":"لا"]);
      });
    });
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = rows[0].map((_,i2) => ({ wch: [4,18,12,8,16,8,24,12,14,10][i2]||12 }));
    XLSX.utils.book_append_sheet(wb, ws, "المخالفات");
    XLSX.writeFile(wb, `سجل_المخالفات_${getCurrentYear()}.xlsx`);
    showToast("تم تصدير السجل", "success");
  }

  /* ====================================================
     EXAM SCHEDULE - جدول الامتحانات الفصلية
     ==================================================== */
  function renderExamSchedule() {
    const classes  = DB.getClasses();
    const _excu    = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const _canEdit = _excu?.role === ROLES.ADMIN || _excu?.role === ROLES.TEACHER;
    return `
    <div class="page active" id="page-exam-schedule">
      <div class="page-header">
        <h2>📋 جدول الامتحانات</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${_canEdit ? `<button class="btn-primary" onclick="AdminUI.showAddExamModal()">+ إضافة امتحان</button>` : ""}
          <button class="btn-secondary" onclick="AdminUI._exportExamExcel()">📊 Excel</button>
        </div>
      </div>
      <div class="search-bar">
        <select class="filter-select" id="examTermSel" onchange="AdminUI._loadExamTable()">
          <option value="">كل الفصول</option>
          ${EXAM_TERMS.map(t=>`<option value="${t}">${t}</option>`).join("")}
        </select>
        <select class="filter-select" id="examClassSel" onchange="AdminUI._loadExamTable()">
          <option value="">كل الصفوف</option>
          ${Object.entries(classes).map(([id,c])=>`<option value="${id}">${c.name}</option>`).join("")}
        </select>
        <input type="date" class="filter-select" id="examDateFrom" placeholder="من تاريخ"
               onchange="AdminUI._loadExamTable()">
        <input type="date" class="filter-select" id="examDateTo" placeholder="إلى تاريخ"
               onchange="AdminUI._loadExamTable()">
      </div>
      <div id="examContainer"></div>
    </div>`;
  }

  function _arabicDay(dateStr) {
    if (!dateStr) return "";
    const days = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
    try { return days[new Date(dateStr).getDay()]; } catch { return ""; }
  }

  function _loadExamTable() {
    const container = document.getElementById("examContainer");
    if (!container) return;
    const year     = getCurrentYear();
    const term     = document.getElementById("examTermSel")?.value  || "";
    const classId  = document.getElementById("examClassSel")?.value || "";
    const dateFrom = document.getElementById("examDateFrom")?.value || "";
    const dateTo   = document.getElementById("examDateTo")?.value   || "";
    const _etcu    = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isAdmin  = _etcu?.role === ROLES.ADMIN;
    const isTeacher= _etcu?.role === ROLES.TEACHER;
    const teacherSubIds = isTeacher ? (_etcu?.subjectIds || (_etcu?.subjectId ? [_etcu.subjectId] : [])) : [];

    const exams    = Object.values(DB.getExamSchedule(year));
    const subjects = DB.getSubjects();
    const classes  = DB.getClasses();

    let rows = exams.filter(e => {
      if (term    && e.term    !== term)    return false;
      if (classId && e.classId !== classId) return false;
      if (dateFrom && (e.date||"") < dateFrom) return false;
      if (dateTo   && (e.date||"") > dateTo)   return false;
      return true;
    }).sort((a,b) => (a.date||"") > (b.date||"") ? 1 : -1);

    if (!rows.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>لا توجد امتحانات مسجّلة. اضغط "+ إضافة امتحان"</p></div>`;
      return;
    }

    // تجميع حسب الفصل
    const byTerm = {};
    rows.forEach(e => {
      const t = e.term || "—";
      if (!byTerm[t]) byTerm[t] = [];
      byTerm[t].push(e);
    });

    let html = "";
    Object.entries(byTerm).forEach(([term2, termExams]) => {
      const tbody = termExams.map((e,i) => {
        const cls  = DB.getClass(e.classId);
        const sub  = subjects[e.subjectId];
        return `<tr>
          <td style="text-align:center">${i+1}</td>
          <td style="white-space:nowrap">${formatDate(e.date)}</td>
          <td style="text-align:center">${_arabicDay(e.date)}</td>
          <td>${esc(cls?.name||"—")}</td>
          <td><b>${esc(sub?.name||"—")}</b></td>
          <td style="text-align:center">${e.startTime||""} — ${e.endTime||""}</td>
          <td>${esc(e.hall||"—")}</td>
          <td style="color:var(--gray-500);font-size:12px">${esc(e.notes||"")}</td>
          ${(isAdmin || (isTeacher && teacherSubIds.includes(e.subjectId))) ? `<td>
            <button class="btn-secondary btn-xs" onclick="AdminUI.showAddExamModal('${e.id}')">✏</button>
            <button class="btn-danger btn-xs"    onclick="AdminUI._deleteExam('${e.id}')">🗑</button>
          </td>` : "<td></td>"}
        </tr>`;
      }).join("");
      html += `
        <div class="card" style="margin-bottom:16px">
          <div class="card-header">
            <h3>📌 ${term2}</h3>
            <button class="btn-secondary btn-sm" onclick="AdminUI._printExamByTerm('${term2}')">🖨 طباعة</button>
          </div>
          <div class="table-wrapper">
            <table class="data-table">
              <thead><tr><th>#</th><th>التاريخ</th><th>اليوم</th><th>الصف</th><th>المادة</th><th>الوقت</th><th>القاعة</th><th>ملاحظات</th><th></th></tr></thead>
              <tbody>${tbody}</tbody>
            </table>
          </div>
        </div>`;
    });
    container.innerHTML = html;
  }

  function showAddExamModal(editId) {
    const year     = getCurrentYear();
    const classes  = DB.getClasses();
    const subjects = DB.getSubjects();
    const _amcu    = Auth.currentUser() || DB.lsGet(LS_KEYS.USER);
    const isTeacher= _amcu?.role === ROLES.TEACHER;
    const tSubIds  = isTeacher ? (_amcu?.subjectIds || (_amcu?.subjectId ? [_amcu.subjectId] : [])) : null;
    let ex = {};
    if (editId) ex = DB.getExamSchedule(year)[editId] || {};

    // للمدرس: فقط موادّه — للمدير: كل المواد
    const subOpts = Object.entries(subjects)
      .filter(([id]) => !tSubIds || tSubIds.includes(id))
      .map(([id,s]) => `<option value="${id}" ${ex.subjectId===id?"selected":""}>${esc(s.name)}</option>`)
      .join("");

    openModal(editId ? "✏ تعديل الامتحان" : "📋 إضافة امتحان", `
      <div class="form-row">
        <div class="form-group">
          <label>الفصل / الدور</label>
          <select class="form-control" id="exMTerm">
            ${EXAM_TERMS.map(t=>`<option value="${t}" ${ex.term===t?"selected":""}>${t}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>الصف</label>
          <select class="form-control" id="exMClass"
                  onchange="AdminUI._checkExamConflict('${editId||""}')">
            <option value="">اختر...</option>
            ${Object.entries(classes).map(([id,c])=>`<option value="${id}" ${ex.classId===id?"selected":""}>${esc(c.name)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>المادة</label>
        <select class="form-control" id="exMSub">
          <option value="">اختر...</option>
          ${subOpts}
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>تاريخ الامتحان</label>
          <input type="date" class="form-control" id="exMDate" value="${ex.date||""}"
                 onchange="AdminUI._checkExamConflict('${editId||""}')">
        </div>
        <div class="form-group">
          <label>وقت البداية</label>
          <input type="time" class="form-control" id="exMFrom" value="${ex.startTime||"09:00"}">
        </div>
        <div class="form-group">
          <label>وقت الانتهاء</label>
          <input type="time" class="form-control" id="exMTo" value="${ex.endTime||"11:00"}">
        </div>
      </div>
      <!-- تحذير التعارض -->
      <div id="exConflictWarn" style="display:none;background:#fef2f2;border:1px solid #fca5a5;
           border-radius:8px;padding:10px 14px;margin-bottom:10px;color:#991b1b;font-size:13px"></div>
      <div class="form-row">
        <div class="form-group">
          <label>القاعة / المكان</label>
          <input type="text" class="form-control" id="exMHall" value="${esc(ex.hall||"")}" placeholder="مثال: قاعة 1">
        </div>
        <div class="form-group">
          <label>ملاحظات</label>
          <input type="text" class="form-control" id="exMNotes" value="${esc(ex.notes||"")}">
        </div>
      </div>
    `, [
      { label:"💾 حفظ", cls:"btn-primary",   action:`AdminUI._saveExam(${editId?`'${editId}'`:"null"})` },
      { label:"إلغاء",  cls:"btn-secondary", action:"closeModalForce()" }
    ]);

    // فحص فوري إن كان تعديل بتاريخ موجود
    if (ex.date && ex.classId) {
      setTimeout(() => AdminUI._checkExamConflict(editId || ""), 100);
    }
  }

  function _checkExamConflict(editId) {
    const warn    = document.getElementById("exConflictWarn");
    if (!warn) return;
    const classId = document.getElementById("exMClass")?.value;
    const date    = document.getElementById("exMDate")?.value;
    if (!classId || !date) { warn.style.display = "none"; return; }

    const year    = getCurrentYear();
    const subjects= DB.getSubjects();
    const classes = DB.getClasses();
    const exams   = Object.values(DB.getExamSchedule(year));

    // ابحث عن امتحانات نفس الصف في نفس اليوم (عدا السجل المُعدَّل)
    const conflicts = exams.filter(e =>
      e.classId === classId &&
      e.date    === date    &&
      e.id      !== editId
    );

    if (!conflicts.length) { warn.style.display = "none"; return; }

    const cls  = classes[classId];
    const list = conflicts.map(e => {
      const sub = subjects[e.subjectId];
      return `• ${esc(sub?.name||"مادة غير معروفة")} (${e.startTime||"—"} – ${e.endTime||"—"})`;
    }).join("<br>");

    warn.style.display = "";
    warn.innerHTML = `
      ⚠️ <strong>تعارض في الجدول!</strong><br>
      صف <strong>${esc(cls?.name||"")}</strong> لديه امتحان في هذا اليوم (${formatDate(date)}):<br>
      <div style="margin-top:6px;padding-right:8px;line-height:1.8">${list}</div>
      <div style="margin-top:8px;font-weight:600">يُرجى اختيار يوم مختلف أو التأكد من جدولة الامتحانات.</div>`;
  }

  async function _saveExam(editId) {
    const year = getCurrentYear();
    const data = {
      id:        editId || undefined,
      term:      document.getElementById("exMTerm")?.value,
      classId:   document.getElementById("exMClass")?.value,
      subjectId: document.getElementById("exMSub")?.value,
      date:      document.getElementById("exMDate")?.value,
      startTime: document.getElementById("exMFrom")?.value,
      endTime:   document.getElementById("exMTo")?.value,
      hall:      document.getElementById("exMHall")?.value.trim(),
      notes:     document.getElementById("exMNotes")?.value.trim()
    };
    if (!data.classId || !data.subjectId || !data.date) { showToast("الصف والمادة والتاريخ مطلوبة", "warning"); return; }
    await DB.saveExam(year, data);
    closeModalForce();
    showToast("تم حفظ الامتحان", "success");
    _loadExamTable();
  }

  function _deleteExam(id) {
    confirmAction("حذف هذا الامتحان؟", () => {
      DB.deleteExam(getCurrentYear(), id);
      showToast("تم الحذف", "success");
      _loadExamTable();
    });
  }

  function _printExamByTerm(term) {
    const year     = getCurrentYear();
    const subjects = DB.getSubjects();
    const classes  = DB.getClasses();
    const settings = DB.getSettings();
    const exams    = Object.values(DB.getExamSchedule(year))
      .filter(e => e.term === term)
      .sort((a,b) => (a.date||"") > (b.date||"") ? 1 : -1);

    // تجميع حسب الصف
    const byClass = {};
    exams.forEach(e => {
      if (!byClass[e.classId]) byClass[e.classId] = [];
      byClass[e.classId].push(e);
    });

    let sections = Object.entries(byClass).map(([cid, cexams]) => {
      const cls = DB.getClass(cid);
      const rows = cexams.map((e,i) => `<tr>
        <td style="text-align:center">${i+1}</td>
        <td>${formatDate(e.date)}</td>
        <td style="text-align:center">${_arabicDay(e.date)}</td>
        <td><b>${esc(subjects[e.subjectId]?.name||"—")}</b></td>
        <td style="text-align:center">${e.startTime||""} — ${e.endTime||""}</td>
        <td>${esc(e.hall||"—")}</td>
        <td>${esc(e.notes||"")}</td>
      </tr>`).join("");
      return `<div style="margin-bottom:28px;page-break-after:always">
        <h3 style="margin-bottom:8px;color:#1a56db">${esc(cls?.name||cid)}</h3>
        <table style="width:100%;border-collapse:collapse;direction:rtl">
          <thead><tr style="background:#1a56db;color:#fff">
            <th style="padding:7px 6px">#</th><th style="padding:7px 6px">التاريخ</th>
            <th style="padding:7px 6px">اليوم</th><th style="padding:7px 6px">المادة</th>
            <th style="padding:7px 6px">الوقت</th><th style="padding:7px 6px">القاعة</th>
            <th style="padding:7px 6px">ملاحظات</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
    }).join("");

    const win = window.open("","_blank","width=900,height=700");
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8">
      <title>جدول امتحانات ${term}</title>
      <style>*{font-family:'Segoe UI',Tahoma,sans-serif}body{padding:20px;direction:rtl}
      table td,table th{border:1px solid #ccc;padding:6px 8px;font-size:13px}
      @media print{body{padding:10px}}</style></head><body>
      <div style="text-align:center;margin-bottom:20px;border-bottom:2px solid #1a56db;padding-bottom:12px">
        <h2 style="margin:0;color:#1a56db">${esc(settings.schoolName||"المدرسة")}</h2>
        <h3 style="margin:4px 0">جدول امتحانات — ${esc(term)}</h3>
        <p style="margin:0;color:#666">السنة الدراسية: ${year}</p>
      </div>
      ${sections}
      </body></html>`);
    win.document.close();
    setTimeout(()=>win.print(), 600);
  }

  function _exportExamExcel() {
    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل", "warning"); return; }
    const year     = getCurrentYear();
    const exams    = Object.values(DB.getExamSchedule(year))
                          .sort((a,b)=>(a.date||"")>(b.date||"")?1:-1);
    const subjects = DB.getSubjects();
    const header   = ["الفصل","التاريخ","اليوم","الصف","المادة","من","إلى","القاعة","ملاحظات"];
    const rows     = [header, ...exams.map(e => [
      e.term||"", e.date||"", _arabicDay(e.date),
      DB.getClass(e.classId)?.name||"",
      subjects[e.subjectId]?.name||"",
      e.startTime||"", e.endTime||"", e.hall||"", e.notes||""
    ])];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [12,14,8,14,16,8,8,10,16].map(w=>({wch:w}));
    XLSX.utils.book_append_sheet(wb, ws, "جدول الامتحانات");
    XLSX.writeFile(wb, `جدول_الامتحانات_${year}.xlsx`);
    showToast("تم تصدير جدول الامتحانات", "success");
  }

  /* ====================================================
     MONTHLY SECTION REPORT - تقرير الشعبة الشهري
     ==================================================== */
  function renderMonthlyReport() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-monthly-report">
      <div class="page-header">
        <h2>📊 تقرير الشعبة الشهري</h2>
      </div>
      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div class="form-row" style="align-items:flex-end">
            <div class="form-group" style="flex:1">
              <label>الصف</label>
              <select class="form-control" id="mrClassSel" onchange="AdminUI._mrLoadSections()">
                <option value="">اختر الصف...</option>
                ${Object.entries(classes).map(([id,c])=>`<option value="${id}">${c.name}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="flex:1">
              <label>الشعبة</label>
              <select class="form-control" id="mrSecSel">
                <option value="">اختر الشعبة...</option>
              </select>
            </div>
            <div class="form-group" style="flex:1">
              <label>المادة</label>
              <select class="form-control" id="mrSubSel">
                <option value="">اختر المادة...</option>
                ${Object.entries(DB.getSubjects()).map(([id,s])=>`<option value="${id}">${esc(s.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="flex:1">
              <label>الفترة / الشهر</label>
              <select class="form-control" id="mrPeriodSel">
                ${Object.entries(GRADE_SYSTEM).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <button class="btn-primary" onclick="AdminUI._loadMonthlyReport()">عرض</button>
            </div>
          </div>
        </div>
      </div>
      <div id="mrContainer">
        <div class="empty-state"><div class="empty-icon">📊</div><p>اختر الشعبة والمادة والفترة ثم اضغط عرض</p></div>
      </div>
    </div>`;
  }

  function _mrLoadSections() {
    const cid = document.getElementById("mrClassSel")?.value;
    const sel = document.getElementById("mrSecSel");
    if (!sel) return;
    sel.innerHTML = `<option value="">اختر الشعبة...</option>` +
      (cid ? Object.entries(DB.getSections(cid)).map(([id,s])=>`<option value="${id}">${esc(s.name)}</option>`).join("") : "");
  }

  function _loadMonthlyReport() {
    const container = document.getElementById("mrContainer");
    if (!container) return;
    const classId  = document.getElementById("mrClassSel")?.value;
    const secId    = document.getElementById("mrSecSel")?.value;
    const subId    = document.getElementById("mrSubSel")?.value;
    const period   = document.getElementById("mrPeriodSel")?.value;
    if (!secId || !subId || !period) { showToast("اختر الشعبة والمادة والفترة", "warning"); return; }

    const year     = getCurrentYear();
    const students = DB.getStudentsBySection(secId).sort((a,b)=>a.name.localeCompare(b.name,"ar"));
    const grades   = DB.getGrades(year);
    const cls      = DB.getClass(classId);
    const sec      = classId ? DB.getSection(classId, secId) : null;
    const sub      = DB.getSubject(subId);
    const pLabel   = GRADE_SYSTEM[period]?.label || period;
    const maxScore = GRADE_SYSTEM[period]?.max || 100;

    const rows = students.map((stu,i) => {
      const g   = (grades[stu.id]||{})[subId]||{};
      const raw = g[period];
      const val = (raw !== undefined && raw !== null && raw !== "") ? Number(raw) : null;
      return { rank: i+1, name: stu.name, id: stu.id, val };
    });

    const scored   = rows.filter(r => r.val !== null);
    const passed   = scored.filter(r => r.val >= (maxScore * PASS_PERCENT / 100));
    const failed   = scored.filter(r => r.val <  (maxScore * PASS_PERCENT / 100));
    const avgScore = scored.length ? Math.round(scored.reduce((s,r)=>s+r.val,0)/scored.length) : 0;
    const highest  = scored.length ? Math.max(...scored.map(r=>r.val)) : "—";
    const lowest   = scored.length ? Math.min(...scored.map(r=>r.val)) : "—";

    const tbody = rows.map((r,i) => {
      const hasVal = r.val !== null;
      const pass   = hasVal && r.val >= (maxScore * PASS_PERCENT / 100);
      return `<tr>
        <td style="text-align:center">${i+1}</td>
        <td>${esc(r.name)}</td>
        <td style="text-align:center;font-weight:700">${hasVal ? r.val : '—'}</td>
        <td style="text-align:center">${hasVal ? `<span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span>` : '—'}</td>
      </tr>`;
    }).join("");

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>${esc(cls?.name||"")} — شعبة ${esc(sec?.name||"")} | ${esc(sub?.name||"")} | ${pLabel}</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn-secondary btn-sm" onclick="AdminUI._printMonthlyReport()">🖨 طباعة PDF</button>
            <button class="btn-secondary btn-sm" onclick="AdminUI._exportMonthlyExcel()">📊 Excel</button>
          </div>
        </div>
        <div class="card-body">
          <div class="stats-grid" style="margin-bottom:14px">
            <div class="stat-card"><div class="stat-icon">👨‍🎓</div><div class="stat-value">${students.length}</div><div class="stat-label">طلاب</div></div>
            <div class="stat-card green"><div class="stat-icon">✅</div><div class="stat-value">${passed.length}</div><div class="stat-label">ناجح</div></div>
            <div class="stat-card red"><div class="stat-icon">❌</div><div class="stat-value">${failed.length}</div><div class="stat-label">راسب</div></div>
            <div class="stat-card blue"><div class="stat-icon">📈</div><div class="stat-value">${avgScore}</div><div class="stat-label">المعدل</div></div>
            <div class="stat-card"><div class="stat-icon">⬆</div><div class="stat-value">${highest}</div><div class="stat-label">الأعلى</div></div>
            <div class="stat-card"><div class="stat-icon">⬇</div><div class="stat-value">${lowest}</div><div class="stat-label">الأدنى</div></div>
          </div>
          <div class="table-wrapper">
            <table class="data-table">
              <thead><tr><th>#</th><th>اسم الطالب</th><th>الدرجة / ${maxScore}</th><th>النتيجة</th></tr></thead>
              <tbody>${tbody}</tbody>
            </table>
          </div>
        </div>
      </div>`;

    // تخزين البيانات للطباعة
    window._mrPrintData = { cls, sec, sub, pLabel, maxScore, year, rows, students, passed, failed, avgScore, highest, lowest };
  }

  function _printMonthlyReport() {
    const d = window._mrPrintData;
    if (!d) { showToast("اعرض التقرير أولاً", "warning"); return; }
    const settings = DB.getSettings();
    const tbody = d.rows.map((r,i) => {
      const hasVal = r.val !== null;
      const pass   = hasVal && r.val >= (d.maxScore * PASS_PERCENT / 100);
      return `<tr>
        <td style="text-align:center;border:1px solid #ccc;padding:6px">${i+1}</td>
        <td style="border:1px solid #ccc;padding:6px">${esc(r.name)}</td>
        <td style="text-align:center;font-weight:700;border:1px solid #ccc;padding:6px">${hasVal?r.val:"—"}</td>
        <td style="text-align:center;border:1px solid #ccc;padding:6px;color:${pass?"#166534":"#991b1b"}">${hasVal?(pass?"ناجح":"راسب"):"—"}</td>
      </tr>`;
    }).join("");

    const win = window.open("","_blank","width=850,height=700");
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8">
      <title>تقرير شهري</title>
      <style>*{font-family:'Segoe UI',Tahoma,sans-serif;margin:0;padding:0}
      body{padding:24px;direction:rtl;font-size:14px}
      .hdr{text-align:center;border-bottom:3px double #1a56db;padding-bottom:12px;margin-bottom:16px}
      .hdr h2{color:#1a56db;font-size:20px} .hdr p{color:#555;margin-top:4px}
      .info-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;margin-bottom:14px;font-size:13px}
      .info-grid span{color:#555} .info-grid b{color:#111}
      .stats{display:flex;gap:16px;margin-bottom:14px;flex-wrap:wrap}
      .stat{border:1px solid #e2e8f0;border-radius:8px;padding:8px 16px;text-align:center;min-width:80px}
      .stat .sv{font-size:22px;font-weight:700;color:#1a56db}
      .stat .sl{font-size:11px;color:#666;margin-top:2px}
      table{width:100%;border-collapse:collapse}
      thead tr{background:#1a56db;color:#fff}
      thead th{padding:8px 6px;border:1px solid #1245a8}
      .sig{display:flex;justify-content:space-between;margin-top:40px;padding-top:12px}
      .sig-box{text-align:center;width:200px}
      .sig-line{border-top:1px solid #333;margin-bottom:6px}
      @media print{body{padding:12px}}</style></head><body>
      <div class="hdr">
        <h2>${esc(settings.schoolName||"المدرسة")}</h2>
        <p>تقرير درجات الفترة — ${esc(d.pLabel)} | السنة الدراسية: ${d.year}</p>
      </div>
      <div class="info-grid">
        <div><span>الصف: </span><b>${esc(d.cls?.name||"—")}</b></div>
        <div><span>الشعبة: </span><b>${esc(d.sec?.name||"—")}</b></div>
        <div><span>المادة: </span><b>${esc(d.sub?.name||"—")}</b></div>
        <div><span>الفترة: </span><b>${d.pLabel} / ${d.maxScore}</b></div>
        <div><span>تاريخ الإصدار: </span><b>${formatDate(todayStr())}</b></div>
      </div>
      <div class="stats">
        <div class="stat"><div class="sv">${d.students.length}</div><div class="sl">طلاب</div></div>
        <div class="stat"><div class="sv" style="color:#166534">${d.passed.length}</div><div class="sl">ناجح</div></div>
        <div class="stat"><div class="sv" style="color:#991b1b">${d.failed.length}</div><div class="sl">راسب</div></div>
        <div class="stat"><div class="sv">${d.avgScore}</div><div class="sl">المعدل</div></div>
        <div class="stat"><div class="sv">${d.highest}</div><div class="sl">الأعلى</div></div>
        <div class="stat"><div class="sv">${d.lowest}</div><div class="sl">الأدنى</div></div>
      </div>
      <table>
        <thead><tr><th>#</th><th>اسم الطالب</th><th>الدرجة / ${d.maxScore}</th><th>النتيجة</th></tr></thead>
        <tbody>${tbody}</tbody>
      </table>
      <div class="sig">
        <div class="sig-box"><div class="sig-line"></div><p>توقيع المدرس / المدرسة</p></div>
        <div class="sig-box"><div class="sig-line"></div><p>توقيع المدير / المديرة</p></div>
      </div>
      </body></html>`);
    win.document.close();
    setTimeout(()=>win.print(),600);
  }

  function _exportMonthlyExcel() {
    const d = window._mrPrintData;
    if (!d || !window.XLSX) { showToast("اعرض التقرير أولاً أو انتظر تحميل Excel", "warning"); return; }
    const header = ["#","اسم الطالب",`الدرجة / ${d.maxScore}`,"النتيجة"];
    const rows   = [header, ...d.rows.map((r,i) => {
      const hasVal = r.val !== null;
      const pass   = hasVal && r.val >= (d.maxScore * PASS_PERCENT / 100);
      return [i+1, r.name, hasVal?r.val:"—", hasVal?(pass?"ناجح":"راسب"):"—"];
    })];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{wch:4},{wch:24},{wch:12},{wch:8}];
    XLSX.utils.book_append_sheet(wb, ws, d.pLabel);
    XLSX.writeFile(wb, `تقرير_${d.sub?.name||""}_${d.pLabel}_${d.year}.xlsx`);
    showToast("تم تصدير التقرير", "success");
  }

  /* ====================================================
     MIDTERM ENTRY - صفحة إدخال درجات نصف السنة
     ==================================================== */
  function renderMidterm() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-midterm-entry">
      <div class="page-header">
        <h2>📊 درجات نصف السنة</h2>
        <div class="page-actions">
          <button class="btn-primary" id="midtermSaveBtn"
            onclick="AdminUI.saveMidtermAll()" style="display:none">
            💾 حفظ جميع الدرجات
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
            <div class="form-group" style="flex:1;min-width:160px;margin:0">
              <label class="form-label">الصف</label>
              <select class="form-control" id="midtermClass" onchange="AdminUI.loadMidtermSections()">
                <option value="">— اختر الصف —</option>
                ${Object.entries(classes).map(([cid,c]) =>
                  `<option value="${cid}">${c.name}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="flex:1;min-width:160px;margin:0">
              <label class="form-label">الشعبة</label>
              <select class="form-control" id="midtermSection" onchange="AdminUI.loadMidtermTable()">
                <option value="">— اختر الشعبة —</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div id="midtermTableWrap">
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">📊</div>
          <p>اختر الصف والشعبة لعرض جدول الدرجات</p>
        </div>
      </div>
    </div>`;
  }

  function loadMidtermSections() {
    const classId = document.getElementById("midtermClass")?.value;
    const secSel  = document.getElementById("midtermSection");
    if (!secSel) return;
    secSel.innerHTML = `<option value="">— اختر الشعبة —</option>`;
    const wrap = document.getElementById("midtermTableWrap");
    if (wrap) wrap.innerHTML = `
      <div class="empty-state" style="padding:60px 20px">
        <div class="empty-icon">📊</div>
        <p>اختر الشعبة لعرض جدول الدرجات</p>
      </div>`;
    const saveBtn = document.getElementById("midtermSaveBtn");
    if (saveBtn) saveBtn.style.display = "none";
    if (!classId) return;
    const secs = DB.getSections(classId);
    Object.entries(secs).forEach(([sid, s]) => {
      secSel.innerHTML += `<option value="${sid}">${esc(s.name)}</option>`;
    });
  }

  function loadMidtermTable() {
    const classId   = document.getElementById("midtermClass")?.value;
    const sectionId = document.getElementById("midtermSection")?.value;
    const wrap      = document.getElementById("midtermTableWrap");
    const saveBtn   = document.getElementById("midtermSaveBtn");
    if (!wrap) return;

    if (!classId || !sectionId) {
      wrap.innerHTML = `
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">📊</div>
          <p>اختر الصف والشعبة لعرض جدول الدرجات</p>
        </div>`;
      if (saveBtn) saveBtn.style.display = "none";
      return;
    }

    const students = DB.getStudentsBySection(sectionId);
    const subjects  = Object.entries(DB.getSubjects());
    const year      = getCurrentYear();

    if (!students.length) {
      wrap.innerHTML = `
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">👨‍🎓</div>
          <p>لا يوجد طلاب في هذه الشعبة</p>
        </div>`;
      if (saveBtn) saveBtn.style.display = "none";
      return;
    }

    if (saveBtn) saveBtn.style.display = "";

    const subHeaders = subjects.map(([, sub]) =>
      `<th style="min-width:110px;text-align:center">${esc(sub.name)}</th>`).join("");

    const rows = students.map((stu, idx) => {
      const cells = subjects.map(([subId]) => {
        const g   = DB.getStudentSubjectGrade(year, stu.id, subId);
        const val = (g.midterm !== undefined && g.midterm !== null && g.midterm !== "") ? g.midterm : "";
        const inputStyle = val !== "" && Number(val) < PASS_PERCENT
          ? "border-color:var(--danger);color:var(--danger)"
          : val !== "" ? "border-color:var(--success);color:var(--success)" : "";
        return `<td style="text-align:center;padding:5px 3px">
          <input type="number" min="0" max="100"
            class="midterm-input"
            data-stu="${stu.id}" data-sub="${subId}"
            value="${val}"
            style="width:72px;text-align:center;border:1.5px solid var(--gray-200);
                   border-radius:6px;padding:4px 6px;font-size:13px;
                   font-family:var(--font);background:var(--surface);${inputStyle}"
            oninput="AdminUI._midtermValidate(this)"
            placeholder="—">
        </td>`;
      }).join("");

      return `<tr>
        <td style="text-align:center;color:var(--gray-400);font-size:12px">${idx + 1}</td>
        <td><strong>${esc(stu.name)}</strong></td>
        ${cells}
      </tr>`;
    }).join("");

    wrap.innerHTML = `
      <div class="card">
        <div class="card-header" style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px">
          <h3 style="margin:0;font-size:13px;color:var(--gray-500)">
            الدرجة من 100 · أخضر = ناجح · أحمر = راسب · فارغ = لم يُرصَد
          </h3>
          <span class="chip blue">${students.length} طالب</span>
        </div>
        <div class="table-wrapper" style="overflow-x:auto">
          <table style="min-width:500px">
            <thead>
              <tr>
                <th style="width:36px">#</th>
                <th style="min-width:150px">اسم الطالب</th>
                ${subHeaders}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function _midtermValidate(input) {
    if (input.value === "") {
      input.style.borderColor = "var(--gray-200)";
      input.style.color = "";
      return;
    }
    let v = parseInt(input.value);
    if (isNaN(v) || v < 0) { input.value = 0; v = 0; }
    if (v > 100) { input.value = 100; v = 100; }
    if (v < PASS_PERCENT) {
      input.style.borderColor = "var(--danger)";
      input.style.color = "var(--danger)";
    } else {
      input.style.borderColor = "var(--success)";
      input.style.color = "var(--success)";
    }
  }

  async function saveMidtermAll() {
    const year    = getCurrentYear();
    const inputs  = document.querySelectorAll(".midterm-input");
    if (!inputs.length) { showToast("لا توجد بيانات للحفظ", "warning"); return; }

    const saveBtn = document.getElementById("midtermSaveBtn");
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "⏳ جاري الحفظ..."; }

    let count = 0;
    for (const inp of inputs) {
      const stuId = inp.dataset.stu;
      const subId = inp.dataset.sub;
      const raw   = inp.value.trim();
      if (raw === "") continue;
      const val = Math.min(100, Math.max(0, parseInt(raw) || 0));
      await DB.saveGrade(year, stuId, subId, { midterm: val });
      count++;
    }

    if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = "💾 حفظ جميع الدرجات"; }
    showToast(count > 0 ? `✅ تم حفظ ${count} درجة نصف سنة بنجاح` : "لا توجد درجات لحفظها", count > 0 ? "success" : "warning");
  }

  return {
    renderDashboard, renderStudents, renderTeachers, renderSubjects,
    renderGrades, renderAttendance, renderReports, renderParents,
    filterStudents, loadGradeSection, loadGradeTable, loadStudentsList,
    showStudentGrades, onGradeInput, updateRowGrades, updateRowTotal,
    saveStudentGrades, saveGradesTable, loadAttSections, loadAttTable,
    setAttend, markAll, saveAttendance,
    showSettingsModal, saveSettings,
    showClassModal, saveClass, deleteClass,
    showSectionModal, saveSection, deleteSection,
    showSubjectModal, saveSubject, deleteSubject,
    showStudentModal, loadStuSections, saveStudent, deleteStudent, deleteSectionStudent, viewStudentReport,
    showUserModal, saveUser, deleteUserAccount,
    sendNotifModal, sendNotif,
    renderYearManagement, showPromoteModal, _showPromoteSrcCount,
    confirmPromote, showNewYearModal, confirmNewYear,
    renderSchedule, loadSchSections, loadScheduleTable,
    openScheduleCell, saveScheduleCell, clearSectionSchedule, exportScheduleExcel,
    showAutoScheduleModal, _addAssignRow, runAutoSchedule, saveAutoSchedule,
    _switchSchedDayTab, showFullSchoolScheduleModal, exportFullScheduleExcel,
    renderTeacherAttendance, loadTeacherAttTable, markAllTeachers,
    saveTeacherAtt, exportTeacherAttExcel,
    renderAdvancedSettings, saveFirebaseConfig, clearFirebaseConfig,
    clearPWACache, copySecurityRules,
    showSchoolSettingsModal, _saveSchoolSettings, confirmResetSetup,
    showTeacherModal, saveTeacher,
    downloadBackup, restoreBackup,
    renderSectionsView, _svShowClasses, _svShowSections, _svShowStudents, _switchClassTab,
    _confirmDeleteSection, showStudentDetails,
    showAddSectionModal, _previewSecImport, _downloadSecTemplate, _saveNewSection,
    showAddStudentToSection, _saveQuickStudent,
    showImportToSection, _doImportToSection,
    initCharts,
    renderOfficialLetters, onLetterTypeChange, updateLetterPreview,
    exportLetterPDF, printLetter,
    runDashSearch, loadDashSections, startVoiceSearch,
    showGradeLocksModal, _unlockField, _unlockAll, _unlockStuField, _unlockStu,
    renderGraduates, loadGraduatesYear, exportGraduatesExcel,
    renderExemptions, switchExemptMode, filterExemptionSections, filterExemptions,
    showExemptionModal, saveExemption, deleteExemption,
    exportExemptionsExcel, printExemptions,
    // Violations
    renderViolations, _loadVioClassChange, _loadVioTable,
    _vioFLoadSections, _vioFLoadStudents, _saveViolationForm, _toggleVioForm,
    showAddViolationModal,
    _saveViolation, _deleteViolation, _notifyViolationParent, _exportViolationsExcel,
    // Exam Schedule
    renderExamSchedule, _loadExamTable,
    showAddExamModal, _checkExamConflict, _saveExam, _deleteExam, _printExamByTerm, _exportExamExcel,
    // Monthly Section Report
    renderMonthlyReport, _mrLoadSections, _loadMonthlyReport,
    _printMonthlyReport, _exportMonthlyExcel,
    // Student Profile Page
    openStudentProfile, renderStudentProfile, _initStudentProfile,
    _spTab, _spToggleVioForm, _spSaveViolation,
    _loadSpVioTable, _spDeleteViolation, _spNotifyParent,
    // Midterm Entry
    renderMidterm, loadMidtermSections, loadMidtermTable,
    _midtermValidate, saveMidtermAll,
    // End Of Year Entry
    renderEndOfYear, loadEoyClassSections, loadEoyTable,
    _eoyValidate, saveEoyAll,
    // Network Share
    renderNetworkShare,
    // Cloud Sync
    runCloudSync, checkSyncStatus,
  };

  /* ── مزامنة السحابة ── */
  async function runCloudSync() {
    const email = document.getElementById('cloudSyncEmail')?.value?.trim();
    const pass  = document.getElementById('cloudSyncPass')?.value;
    if (!email || !pass) { showToast('أدخل البريد وكلمة المرور أولاً', 'warning'); return; }

    localStorage.setItem('cloud_sync_email', email);
    _setSyncStatus('جاري المزامنة...', 'info');

    try {
      const r = await fetch('http://127.0.0.1:3000/api/sync/run', {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'Authorization':'Bearer ' + (localStorage.getItem('sms_jwt')||'') },
        body: JSON.stringify({ email, password: pass }),
      });
      const d = await r.json();
      if (d.ok) {
        _setSyncStatus('بدأت المزامنة في الخلفية — انتظر 30 ثانية ثم اضغط "حالة المزامنة"', 'success');
        setTimeout(() => Admin.checkSyncStatus(), 8000);
      } else {
        _setSyncStatus(d.error || 'فشلت المزامنة', 'error');
      }
    } catch {
      _setSyncStatus('الخادم المحلي غير متصل — شغّل التطبيق من start-desktop.bat', 'error');
    }
  }

  async function checkSyncStatus() {
    try {
      const r = await fetch('http://127.0.0.1:3000/api/sync/status', {
        headers: { 'Authorization':'Bearer ' + (localStorage.getItem('sms_jwt')||'') }
      });
      const d = await r.json();
      const icons = { idle:'⏸', syncing:'🔄', success:'✅', error:'❌' };
      const colors = { idle:'#64748b', syncing:'#1a56db', success:'#16a34a', error:'#dc2626' };
      _setSyncStatus((icons[d.status]||'') + ' ' + (d.message || d.status) +
        (d.lastSync ? ' — آخر مزامنة: ' + new Date(d.lastSync).toLocaleTimeString('ar-IQ') : ''),
        d.status === 'success' ? 'success' : d.status === 'error' ? 'error' : 'info');
    } catch {
      _setSyncStatus('الخادم المحلي غير متصل', 'error');
    }
  }

  function _setSyncStatus(msg, type) {
    const box = document.getElementById('syncStatusBox');
    if (!box) return;
    const colors = { info:'#eff6ff', success:'#f0fdf4', error:'#fef2f2', warning:'#fffbeb' };
    const borders = { info:'#bfdbfe', success:'#bbf7d0', error:'#fecaca', warning:'#fde68a' };
    box.style.display = 'block';
    box.style.background = colors[type] || colors.info;
    box.style.border = '1px solid ' + (borders[type] || borders.info);
    box.style.borderRadius = '8px';
    box.style.padding = '10px 14px';
    box.style.fontSize = '13px';
    box.textContent = msg;
  }

  /* ====================================================
     END OF YEAR ENTRY - صفحة إدخال درجات آخر السنة
     ==================================================== */
  function renderEndOfYear() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-eoy-entry">
      <div class="page-header">
        <h2>🎓 درجات آخر السنة</h2>
        <div class="page-actions">
          <button class="btn-primary" id="eoySaveBtn"
            onclick="AdminUI.saveEoyAll()" style="display:none">
            💾 حفظ جميع الدرجات
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="card-body">
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
            <div class="form-group" style="flex:1;min-width:160px;margin:0">
              <label class="form-label">الصف</label>
              <select class="form-control" id="eoyClass" onchange="AdminUI.loadEoyClassSections()">
                <option value="">— اختر الصف —</option>
                ${Object.entries(classes).map(([cid,c]) =>
                  `<option value="${cid}">${c.name}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="flex:1;min-width:160px;margin:0">
              <label class="form-label">الشعبة</label>
              <select class="form-control" id="eoySection" onchange="AdminUI.loadEoyTable()">
                <option value="">— اختر الشعبة —</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div id="eoyTableWrap">
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">🎓</div>
          <p>اختر الصف والشعبة لعرض جدول الدرجات</p>
        </div>
      </div>
    </div>`;
  }

  function loadEoyClassSections() {
    const classId = document.getElementById("eoyClass")?.value;
    const secSel  = document.getElementById("eoySection");
    if (!secSel) return;
    secSel.innerHTML = `<option value="">— اختر الشعبة —</option>`;
    const wrap = document.getElementById("eoyTableWrap");
    if (wrap) wrap.innerHTML = `
      <div class="empty-state" style="padding:60px 20px">
        <div class="empty-icon">🎓</div>
        <p>اختر الشعبة لعرض جدول الدرجات</p>
      </div>`;
    const saveBtn = document.getElementById("eoySaveBtn");
    if (saveBtn) saveBtn.style.display = "none";
    if (!classId) return;
    const secs = DB.getSections(classId);
    Object.entries(secs).forEach(([sid, s]) => {
      secSel.innerHTML += `<option value="${sid}">${esc(s.name)}</option>`;
    });
  }

  function loadEoyTable() {
    const classId   = document.getElementById("eoyClass")?.value;
    const sectionId = document.getElementById("eoySection")?.value;
    const wrap      = document.getElementById("eoyTableWrap");
    const saveBtn   = document.getElementById("eoySaveBtn");
    if (!wrap) return;

    if (!classId || !sectionId) {
      wrap.innerHTML = `
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">🎓</div>
          <p>اختر الصف والشعبة لعرض جدول الدرجات</p>
        </div>`;
      if (saveBtn) saveBtn.style.display = "none";
      return;
    }

    const students = DB.getStudentsBySection(sectionId);
    const subjects  = Object.entries(DB.getSubjects());
    const year      = getCurrentYear();

    if (!students.length) {
      wrap.innerHTML = `
        <div class="empty-state" style="padding:60px 20px">
          <div class="empty-icon">👨‍🎓</div>
          <p>لا يوجد طلاب في هذه الشعبة</p>
        </div>`;
      if (saveBtn) saveBtn.style.display = "none";
      return;
    }

    if (saveBtn) saveBtn.style.display = "";

    const subHeaders = subjects.map(([, sub]) =>
      `<th style="min-width:110px;text-align:center">${esc(sub.name)}</th>`).join("");

    const rows = students.map((stu, idx) => {
      const cells = subjects.map(([subId]) => {
        const g   = DB.getStudentSubjectGrade(year, stu.id, subId);
        const val = (g.endOfYear !== undefined && g.endOfYear !== null && g.endOfYear !== "") ? g.endOfYear : "";
        const inputStyle = val !== "" && Number(val) < PASS_PERCENT
          ? "border-color:var(--danger);color:var(--danger)"
          : val !== "" ? "border-color:var(--success);color:var(--success)" : "";
        return `<td style="text-align:center;padding:5px 3px">
          <input type="number" min="0" max="100"
            class="eoy-input"
            data-stu="${stu.id}" data-sub="${subId}"
            value="${val}"
            style="width:72px;text-align:center;border:1.5px solid var(--gray-200);
                   border-radius:6px;padding:4px 6px;font-size:13px;
                   font-family:var(--font);background:var(--surface);${inputStyle}"
            oninput="AdminUI._eoyValidate(this)"
            placeholder="—">
        </td>`;
      }).join("");

      return `<tr>
        <td style="text-align:center;color:var(--gray-400);font-size:12px">${idx + 1}</td>
        <td><strong>${esc(stu.name)}</strong></td>
        ${cells}
      </tr>`;
    }).join("");

    wrap.innerHTML = `
      <div class="card">
        <div class="card-header" style="display:flex;align-items:center;justify-content:space-between;padding:10px 16px">
          <h3 style="margin:0;font-size:13px;color:var(--gray-500)">
            الدرجة من 100 · أخضر = ناجح · أحمر = راسب · فارغ = لم يُرصَد
          </h3>
          <span class="chip blue">${students.length} طالب</span>
        </div>
        <div class="table-wrapper" style="overflow-x:auto">
          <table style="min-width:500px">
            <thead>
              <tr>
                <th style="width:36px">#</th>
                <th style="min-width:150px">اسم الطالب</th>
                ${subHeaders}
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }

  function _eoyValidate(input) {
    if (input.value === "") {
      input.style.borderColor = "var(--gray-200)";
      input.style.color = "";
      return;
    }
    let v = parseInt(input.value);
    if (isNaN(v) || v < 0) { input.value = 0; v = 0; }
    if (v > 100) { input.value = 100; v = 100; }
    if (v < PASS_PERCENT) {
      input.style.borderColor = "var(--danger)";
      input.style.color = "var(--danger)";
    } else {
      input.style.borderColor = "var(--success)";
      input.style.color = "var(--success)";
    }
  }

  async function saveEoyAll() {
    const year    = getCurrentYear();
    const inputs  = document.querySelectorAll(".eoy-input");
    if (!inputs.length) { showToast("لا توجد بيانات للحفظ", "warning"); return; }

    const saveBtn = document.getElementById("eoySaveBtn");
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = "⏳ جاري الحفظ..."; }

    let count = 0;
    for (const inp of inputs) {
      const stuId = inp.dataset.stu;
      const subId = inp.dataset.sub;
      const raw   = inp.value.trim();
      if (raw === "") continue;
      const val = Math.min(100, Math.max(0, parseInt(raw) || 0));
      await DB.saveGrade(year, stuId, subId, { endOfYear: val });
      count++;
    }

    if (saveBtn) { saveBtn.disabled = false; saveBtn.innerHTML = "💾 حفظ جميع الدرجات"; }
    showToast(count > 0 ? `✅ تم حفظ ${count} درجة آخر سنة بنجاح` : "لا توجد درجات لحفظها", count > 0 ? "success" : "warning");
  }
})();
