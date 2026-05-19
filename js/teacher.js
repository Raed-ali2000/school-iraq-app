/* ===================================================
   teacher.js - واجهة المدرس
   =================================================== */

const TeacherUI = (() => {

  function _getTeacher() { return Auth.currentUser(); }

  // دعم subjectId القديم و subjectIds[] الجديد
  function _getSubjectIds(teacher) {
    if (teacher.subjectIds?.length) return teacher.subjectIds;
    if (teacher.subjectId) return [teacher.subjectId];
    return [];
  }

  /* ====================================================
     DASHBOARD
     ==================================================== */
  function renderDashboard() {
    const teacher    = _getTeacher();
    const sectionIds = teacher.sectionIds || [];
    const subjectIds = _getSubjectIds(teacher);
    const year       = getCurrentYear();
    const todayDate  = todayStr();

    let totalStudents = 0;
    sectionIds.forEach(sid => totalStudents += DB.getStudentsBySection(sid).length);

    const grades = DB.getGrades(year);
    let passCount = 0, failCount = 0;
    sectionIds.forEach(sid => {
      DB.getStudentsBySection(sid).forEach(s => {
        // نحسب النجاح بناءً على أول مادة فقط للعرض السريع
        const subId = subjectIds[0] || "";
        const g = (grades[s.id] || {})[subId] || {};
        const total = calcTotal(g);
        isPass(total) ? passCount++ : failCount++;
      });
    });

    let absentToday = 0;
    sectionIds.forEach(sid => {
      const att = DB.getAttendance(year, todayDate, sid);
      Object.values(att).forEach(v => { if (v === "absent") absentToday++; });
    });

    const subjectChips = subjectIds.map(id => {
      const sub = DB.getSubject(id);
      return sub ? `<span class="chip blue">${esc(sub.name)}</span>` : "";
    }).join(" ");

    return `
    <div class="page active" id="page-t-dashboard">
      <div class="page-header">
        <h2>🏠 الرئيسية</h2>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${subjectChips || '<span class="chip gray">لا مادة محددة</span>'}</div>
      </div>
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-icon">👨‍🎓</div>
          <div class="stat-value">${totalStudents}</div>
          <div class="stat-label">طلابي</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🏫</div>
          <div class="stat-value">${sectionIds.length}</div>
          <div class="stat-label">شعبي</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${passCount}</div>
          <div class="stat-label">ناجح</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">❌</div>
          <div class="stat-value">${failCount}</div>
          <div class="stat-label">راسب</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">🚫</div>
          <div class="stat-value">${absentToday}</div>
          <div class="stat-label">غائب اليوم</div>
        </div>
      </div>

      <!-- شعبي -->
      <div class="card">
        <div class="card-header"><h3>📋 شعبي</h3></div>
        <div class="card-body">
          ${sectionIds.length ? sectionIds.map(sid => {
            const allSecs = DB.getAllSections();
            const sec = allSecs.find(x => x.sectionId === sid);
            const count = DB.getStudentsBySection(sid).length;
            return sec ? `<div class="section-pill active" style="cursor:default;margin:4px">
              ${esc(sec.className)} - ${esc(sec.sectionName)}
              <span class="text-muted text-xs">${count} طالب</span>
            </div>` : "";
          }).join("") : `<span class="text-muted">لم يتم تخصيص شعب لك بعد</span>`}
        </div>
      </div>

      <!-- جدول الامتحانات القادمة -->
      <div class="card" style="margin-top:16px">
        <div class="card-header">
          <h3>📋 جدول الامتحانات القادمة</h3>
          <button class="btn-secondary btn-sm" onclick="App.navigate('exam-schedule')">عرض الكل</button>
        </div>
        <div id="t-exam-widget">
          <div class="card-body text-center text-muted">جاري التحميل...</div>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     GRADES PAGE
     ==================================================== */
  function renderGrades() {
    const teacher    = _getTeacher();
    const sectionIds = teacher.sectionIds || [];
    const subjectIds = _getSubjectIds(teacher);

    if (!subjectIds.length) return `<div class="page active"><div class="empty-state"><div class="empty-icon">📝</div><p>لم يتم تخصيص مادة لك بعد</p></div></div>`;
    if (!sectionIds.length) return `<div class="page active"><div class="empty-state"><div class="empty-icon">🏫</div><p>لم يتم تخصيص شعبة لك بعد</p></div></div>`;

    const allSecs    = DB.getAllSections();
    const oneSub     = subjectIds.length === 1;
    const oneSec     = sectionIds.length === 1;
    const firstSub   = subjectIds[0];
    const firstSec   = sectionIds[0];
    const firstSubName = DB.getSubject(firstSub)?.name || "";

    const html = `
    <div class="page active" id="page-t-grades">
      <div class="page-header">
        <h2>📝 الدرجات${oneSub ? ` — ${esc(firstSubName)}` : ""}</h2>
        <button class="btn-secondary" onclick="Reports.exportTeacherGrades()">📊 تصدير</button>
      </div>
      <div class="search-bar">
        ${!oneSub ? `
        <select class="filter-select" id="tGradeSubject" onchange="TeacherUI.loadGradeTable()">
          <option value="">اختر المادة...</option>
          ${subjectIds.map(id => {
            const sub = DB.getSubject(id);
            return sub ? `<option value="${id}">${esc(sub.name)}</option>` : "";
          }).join("")}
        </select>` : `<input type="hidden" id="tGradeSubject" value="${firstSub}">`}
        ${!oneSec ? `
        <select class="filter-select" id="tGradeSec" onchange="TeacherUI.loadGradeTable()">
          <option value="">اختر الشعبة...</option>
          ${sectionIds.map(sid => {
            const sec = allSecs.find(x => x.sectionId === sid);
            return sec ? `<option value="${sid}">${esc(sec.className)} - ${esc(sec.sectionName)}</option>` : "";
          }).join("")}
        </select>` : `<input type="hidden" id="tGradeSec" value="${firstSec}">`}
      </div>
      <div id="tGradeContainer">
        <div class="empty-state"><div class="empty-icon">📝</div><p>اختر الشعبة</p></div>
      </div>
    </div>`;

    // تحميل الجدول تلقائياً إذا كانت المادة والشعبة محددتين مسبقاً
    if (oneSub && oneSec) {
      setTimeout(() => TeacherUI.loadGradeTable(), 0);
    }
    return html;
  }

  function loadGradeTable() {
    const subjectId = document.getElementById("tGradeSubject")?.value;
    const sectionId = document.getElementById("tGradeSec")?.value;
    if (!sectionId || !subjectId) return;

    const year      = getCurrentYear();
    const students  = DB.getStudentsBySection(sectionId);
    const container = document.getElementById("tGradeContainer");
    if (!container) return;

    if (!students.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لا يوجد طلاب</p></div>`;
      return;
    }

    const FIELD_LABELS = { monthly1:"شهري 1", monthly2:"شهري 2", midterm:"نصف السنة", monthly3:"شهري 3", monthly4:"شهري 4", endOfYear:"آخر السنة" };
    const ALL_FIELDS   = ["monthly1","monthly2","midterm","monthly3","monthly4","endOfYear"];

    // احسب كم طالب مقفول كليا لإظهار شريط التحذير
    let fullyLockedCount = 0;
    students.forEach(s => {
      const lf = DB.getStudentLockedFields(year, sectionId, subjectId, s.id);
      if (ALL_FIELDS.every(f => lf.includes(f))) fullyLockedCount++;
    });

    const rows = students.map((s, i) => {
      const stuLockedFields = DB.getStudentLockedFields(year, sectionId, subjectId, s.id);
      const stuAllLocked    = ALL_FIELDS.every(f => stuLockedFields.includes(f));
      const g  = DB.getStudentSubjectGrade(year, s.id, subjectId);
      const bd = calcGradeBreakdown(g);
      const hasM1M2 = g.monthly1 !== undefined || g.monthly2 !== undefined;
      const hasMid  = g.midterm  !== undefined;
      const hasM3M4 = g.monthly3 !== undefined || g.monthly4 !== undefined;
      const hasAny  = hasM1M2 || hasMid || hasM3M4;
      const pass    = bd.hasEY && hasAny && isPass(bd.finalResult);

      const tinp = (key, val) => {
        const isLocked = stuLockedFields.includes(key);
        const cls = val !== "" ? (Number(val) >= 50 ? "pass" : "fail") : "";
        if (isLocked) {
          return `<div class="grade-locked-cell" data-key="${key}" data-locked="1" data-value="${val}">
            <span class="grade-locked-val ${val!==""?(Number(val)>=50?"pass-val":"fail-val"):""}">${val !== "" ? val : "—"}</span>
            <span class="lock-icon" title="مقفولة">🔒</span>
          </div>`;
        }
        return `<input class="grade-input grade-matrix-inp ${cls}" type="number" min="0" max="100"
          value="${val}" data-key="${key}" data-max="100" lang="en" inputmode="numeric"
          oninput="TeacherUI._onGradeInp(this)"
          onchange="TeacherUI._updateRow(this.closest('tr'))">`;
      };
      const cb = (val, show, spanCls) =>
        `<td class="calc-cell text-center"><span class="calc-badge ${show?(val>=50?'calc-pass':'calc-fail'):'calc-empty'} ${spanCls||''}">${show?val:'—'}</span></td>`;

      return `<tr data-sid="${s.id}">
        <td class="text-center text-muted">${i+1}</td>
        <td class="stu-name-cell"><strong>${esc(s.name)}</strong></td>
        <td class="grade-cell-td">${tinp('monthly1', g.monthly1??'')}</td>
        <td class="grade-cell-td">${tinp('monthly2', g.monthly2??'')}</td>
        ${cb(bd.term1, hasM1M2, 'term1-cell')}
        <td class="grade-cell-td mid-cell">${tinp('midterm', g.midterm??'')}</td>
        <td class="grade-cell-td">${tinp('monthly3', g.monthly3??'')}</td>
        <td class="grade-cell-td">${tinp('monthly4', g.monthly4??'')}</td>
        ${cb(bd.term2, hasM3M4, 'term2-cell')}
        <td class="calc-cell text-center"><span class="calc-badge annual-badge ${hasAny?(bd.annual>=50?'calc-pass':'calc-fail'):'calc-empty'} annual-cell">${hasAny?bd.annual:'—'}</span></td>
        <td class="grade-cell-td ey-cell-td">${tinp('endOfYear', g.endOfYear??'')}</td>
        <td class="text-center">
          <span class="calc-badge annual-badge ${bd.hasEY&&hasAny?(pass?'calc-pass':'calc-fail'):'calc-empty'} final-cell">${bd.hasEY&&hasAny?bd.finalResult:'—'}</span>
          <div style="margin-top:3px"><span class="chip ${bd.hasEY&&hasAny?(pass?'green':'red'):'gray'} result-cell">${bd.hasEY&&hasAny?(pass?'ناجح':'راسب'):'—'}</span></div>
        </td>
        <td class="text-center">
          ${stuAllLocked
            ? `<span title="هذا الطالب مقفول بالكامل" style="font-size:16px">🔒</span>`
            : `<button class="btn-save-row" onclick="TeacherUI.saveOneStudent('${s.id}','${sectionId}','${subjectId}')" title="حفظ وقفل هذا الطالب">💾</button>`}
        </td>
      </tr>`;
    }).join("");

    const allLocked = fullyLockedCount === students.length;
    const lockBanner = fullyLockedCount > 0 ? `
      <div class="grade-lock-banner ${allLocked ? "all-locked" : "partial-locked"}">
        🔒 ${allLocked
          ? "جميع طلاب هذه الشعبة/المادة درجاتهم مقفولة — تواصل مع المدير لفتحها"
          : `${fullyLockedCount} طالب من ${students.length} درجاتهم مقفولة — الطلاب الباقون قابلون للتعديل`}
      </div>` : "";

    container.innerHTML = `
    ${lockBanner}
    <div class="card">
      <div class="card-header" style="flex-wrap:wrap;gap:8px">
        <h3 style="margin:0">${students.length} طالب</h3>
        ${!allLocked ? `<button class="btn-success btn-sm" onclick="TeacherUI.saveGrades('${sectionId}','${subjectId}')">💾 حفظ الدرجات</button>` : `<span class="chip red">🔒 كل الطلاب مقفولون — راجع المدير</span>`}
      </div>
      <div class="table-wrapper grades-matrix-wrap">
        <table id="tGradeTable" class="grades-matrix-table">
          <thead>
            <tr>
              <th rowspan="2" style="min-width:36px">#</th>
              <th rowspan="2" style="min-width:140px">اسم الطالب</th>
              <th colspan="2" class="text-center th-group-1">الفصل الأول</th>
              <th rowspan="2" class="text-center calc-th" style="min-width:70px">معدل ف1</th>
              <th rowspan="2" class="text-center th-group-mid" style="min-width:80px">نصف السنة<br><small>/100</small></th>
              <th colspan="2" class="text-center th-group-2">الفصل الثاني</th>
              <th rowspan="2" class="text-center calc-th" style="min-width:70px">معدل ف2</th>
              <th rowspan="2" class="text-center annual-th" style="min-width:70px">السنوي</th>
              <th rowspan="2" class="text-center th-group-ey" style="min-width:80px">آخر السنة<br><small>/100</small></th>
              <th rowspan="2" class="text-center" style="min-width:72px">النتيجة</th>
              <th rowspan="2" class="text-center" style="min-width:40px">🔒</th>
            </tr>
            <tr>
              <th class="text-center th-group-1" style="min-width:76px">شهري 1<br><small>/100</small></th>
              <th class="text-center th-group-1" style="min-width:76px">شهري 2<br><small>/100</small></th>
              <th class="text-center th-group-2" style="min-width:76px">شهري 3<br><small>/100</small></th>
              <th class="text-center th-group-2" style="min-width:76px">شهري 4<br><small>/100</small></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
  }

  function _onGradeInp(inp) {
    const max = Number(inp.dataset.max);
    let val   = Number(inp.value);
    if (val > max) { val = max; inp.value = max; }
    if (val < 0)   { val = 0;   inp.value = 0; }
    inp.className = `grade-input grade-matrix-inp ${val >= 50 ? "pass" : "fail"}`;
    _updateRow(inp.closest("tr"));
  }

  function _updateRow(row) {
    if (!row) return;
    const get = key => {
      const el = row.querySelector(`[data-key="${key}"]`);
      if (!el) return { val: 0, filled: false };
      // حقل مقفول: اقرأ القيمة من data-value
      if (el.dataset.locked) {
        const v = el.dataset.value;
        return { val: Number(v) || 0, filled: v !== "" && v !== undefined };
      }
      return { val: Number(el.value) || 0, filled: el.value !== "" };
    };
    const m1 = get("monthly1"), m2 = get("monthly2"), mid = get("midterm");
    const m3 = get("monthly3"), m4 = get("monthly4");
    const ey = get("endOfYear");
    const hasM1M2 = m1.filled || m2.filled, hasMid = mid.filled, hasM3M4 = m3.filled || m4.filled;
    const hasAny  = hasM1M2 || hasMid || hasM3M4;
    const term1   = Math.round((m1.val + m2.val) / 2);
    const term2   = Math.round((m3.val + m4.val) / 2);
    // نفس صيغة calcGradeBreakdown: دائماً قسمة على 3
    const annual  = Math.round((term1 + mid.val + term2) / 3);
    const hasEY       = ey.filled;
    const finalResult = hasEY ? Math.round((annual + ey.val) / 2) : 0;
    const pass        = hasAny && hasEY && isPass(finalResult);
    const set = (sel, val, show, ok) => {
      const el = row.querySelector(sel);
      if (!el) return;
      el.textContent = show ? val : "—";
      const idCls = sel.slice(1);
      el.className = `calc-badge ${idCls.includes("annual") ? "annual-badge" : ""} ${show ? (ok ? "calc-pass" : "calc-fail") : "calc-empty"} ${idCls}`.replace(/\s+/g, " ").trim();
    };
    set(".term1-cell",  term1,  hasM1M2, term1>=50);
    set(".term2-cell",  term2,  hasM3M4, term2>=50);
    set(".annual-cell", annual, hasAny,  annual>=50);
    const fc = row.querySelector(".final-cell");
    if (fc) {
      fc.textContent = (hasAny && hasEY) ? finalResult : "—";
      fc.className   = `calc-badge annual-badge ${hasAny&&hasEY?(pass?"calc-pass":"calc-fail"):"calc-empty"} final-cell`;
    }
    const rc = row.querySelector(".result-cell");
    if (rc) { rc.textContent = hasAny&&hasEY?(pass?"ناجح":"راسب"):"—"; rc.className=`chip ${hasAny&&hasEY?(pass?"green":"red"):"gray"} result-cell`; }
  }

  // استخراج الحقول المُدخلة (غير المقفولة) من صف طالب
  function _getRowNewFields(row) {
    const data = {}, fields = [];
    ["monthly1","monthly2","midterm","monthly3","monthly4","endOfYear"].forEach(k => {
      const inp = row.querySelector(`input[data-key="${k}"]`);   // inputs فقط، لا divs
      if (inp && inp.value !== "") {
        data[k] = Number(inp.value) || 0;
        fields.push(k);
      }
    });
    return { data, fields };
  }

  async function saveGrades(sectionId, subjectId) {
    const year    = getCurrentYear();
    const teacher = _getTeacher();
    const rows    = document.querySelectorAll("#tGradeTable tbody tr[data-sid]");
    let locked = 0;

    try {
      for (const row of rows) {
        const sid = row.dataset.sid;
        const { data, fields } = _getRowNewFields(row);
        if (!fields.length) continue;
        await DB.saveGrade(year, sid, subjectId, data);
        DB.lockStudentFields(year, sectionId, subjectId, sid, fields, teacher?.name || "");
        locked++;
      }
      showToast(locked > 0
        ? `تم حفظ وقفل ${locked} طالب 🔒`
        : "لا توجد درجات جديدة", locked > 0 ? "success" : "info");
      loadGradeTable();
    } catch(e) {
      showToast("حدث خطأ أثناء الحفظ: " + e.message, "error");
    }
  }

  async function saveOneStudent(studentId, sectionId, subjectId) {
    const year    = getCurrentYear();
    const teacher = _getTeacher();
    const row     = document.querySelector(`#tGradeTable tr[data-sid="${studentId}"]`);
    if (!row) { showToast("لم يُعثر على الطالب", "error"); return; }

    const { data, fields } = _getRowNewFields(row);
    if (!fields.length) { showToast("أدخل درجة أولاً", "warning"); return; }

    try {
      await DB.saveGrade(year, studentId, subjectId, data);
      DB.lockStudentFields(year, sectionId, subjectId, studentId, fields, teacher?.name || "");
      showToast("تم حفظ وقفل درجات الطالب 🔒", "success");
      loadGradeTable();
    } catch(e) {
      showToast("حدث خطأ: " + e.message, "error");
    }
  }

  /* ====================================================
     ATTENDANCE PAGE
     ==================================================== */
  function renderAttendance() {
    const teacher    = _getTeacher();
    const sectionIds = teacher.sectionIds || [];

    return `
    <div class="page active" id="page-t-attendance">
      <div class="page-header">
        <h2>📅 الحضور والغياب</h2>
      </div>
      <div class="search-bar">
        <input type="date" class="filter-select" id="tAttDate" value="${todayStr()}" onchange="TeacherUI.loadAttTable()">
        <select class="filter-select" id="tAttSec" onchange="TeacherUI.loadAttTable()">
          <option value="">اختر الشعبة...</option>
          ${sectionIds.map(sid => {
            const all = DB.getAllSections();
            const sec = all.find(x => x.sectionId === sid);
            return sec ? `<option value="${sid}">${esc(sec.className)} - ${esc(sec.sectionName)}</option>` : "";
          }).join("")}
        </select>
      </div>
      <div id="tAttContainer">
        <div class="empty-state"><div class="empty-icon">📅</div><p>اختر الشعبة لتسجيل الحضور</p></div>
      </div>
    </div>`;
  }

  function loadAttTable() {
    const date      = document.getElementById("tAttDate")?.value || todayStr();
    const sectionId = document.getElementById("tAttSec")?.value;
    if (!sectionId) return;

    const year     = getCurrentYear();
    const students = DB.getStudentsBySection(sectionId);
    const existing = DB.getAttendance(year, date, sectionId);
    const container = document.getElementById("tAttContainer");
    if (!container) return;

    if (!students.length) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لا يوجد طلاب</p></div>`;
      return;
    }

    const pCount = students.filter(s => existing[s.id] === "present").length;
    const aCount = students.filter(s => existing[s.id] === "absent").length;
    const eCount = students.filter(s => existing[s.id] === "excused").length;

    container.innerHTML = `
    <div class="stats-grid" style="margin-bottom:10px">
      <div class="stat-card green"><div class="stat-value">${pCount}</div><div class="stat-label">حاضر</div></div>
      <div class="stat-card red"><div class="stat-value">${aCount}</div><div class="stat-label">غائب</div></div>
      <div class="stat-card blue"><div class="stat-value">${eCount}</div><div class="stat-label">مجاز</div></div>
    </div>
    <div class="card">
      <div class="card-header">
        <h3>${formatDate(date)}</h3>
        <div class="flex gap-8">
          <button class="btn-success btn-sm" onclick="AdminUI.markAll('${sectionId}','${date}','present')">✅ كل حاضر</button>
          <button class="btn-primary btn-sm"  onclick="TeacherUI.saveAttendance('${sectionId}','${date}')">💾 حفظ</button>
        </div>
      </div>
      <div class="table-wrapper">
        <table id="tAttTable">
          <thead><tr><th>#</th><th>الطالب</th><th>حاضر</th><th>غائب</th><th>مجاز</th></tr></thead>
          <tbody>
            ${students.map((s,i) => {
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

  async function saveAttendance(sectionId, date) {
    const year = getCurrentYear();
    const records = {};
    document.querySelectorAll("#tAttTable tbody tr").forEach(row => {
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
    showToast("تم حفظ الحضور", "success");
    loadAttTable();
  }

  /* ====================================================
     STUDENTS PAGE (عرض فقط)
     ==================================================== */
  function renderStudents() {
    const teacher    = _getTeacher();
    const sectionIds = teacher.sectionIds || [];
    const subjectIds = _getSubjectIds(teacher);
    const subjectId  = subjectIds[0] || "";
    const year       = getCurrentYear();

    let html = `<div class="page active" id="page-t-students">
      <div class="page-header">
        <h2>👨‍🎓 طلابي</h2>
        <button class="btn-secondary" onclick="Reports.exportTeacherGrades()">📊 تصدير</button>
      </div>`;

    if (!sectionIds.length) {
      html += `<div class="empty-state"><div class="empty-icon">👨‍🎓</div><p>لم يتم تخصيص شعب لك بعد</p></div></div>`;
      return html;
    }

    sectionIds.forEach(sid => {
      const allSecs = DB.getAllSections();
      const sec = allSecs.find(x => x.sectionId === sid);
      const students = DB.getStudentsBySection(sid);
      html += `
      <div class="card">
        <div class="card-header">
          <h3>${sec ? `${esc(sec.className)} - ${esc(sec.sectionName)}` : sid}</h3>
          <span class="chip blue">${students.length} طالب</span>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>#</th><th>الاسم</th><th>المجموع</th><th>النتيجة</th></tr></thead>
            <tbody>
              ${students.map((s, i) => {
                const g = subjectId ? DB.getStudentSubjectGrade(year, s.id, subjectId) : {};
                const total = calcTotal(g);
                const pass  = isPass(total);
                return `<tr>
                  <td>${i+1}</td>
                  <td><strong>${esc(s.name)}</strong></td>
                  <td class="${pass?'grade-pass':'grade-fail'}">${total}</td>
                  <td><span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
    });
    html += "</div>";
    return html;
  }

  /* ====================================================
     TEACHER SCHEDULE - جدول الحصص الخاص بالمدرس
     ==================================================== */
  function renderSchedule() {
    const teacher   = _getTeacher();
    const teacherId = teacher.uid;
    const subjects  = DB.getSubjects();
    const classes   = DB.getClasses();

    // بناء جدول أسماء الشعب
    const secNames = {};
    Object.entries(classes).forEach(([, cls]) => {
      Object.entries(cls.sections || {}).forEach(([sid, sec]) => {
        secNames[sid] = `${cls.name} / ${sec.name}`;
      });
    });

    // استخراج حصص هذا المدرس من جميع الشعب
    const mySched = {}; // { "day_period": { subjectId, secId } }
    const allSecIds = Object.keys(secNames);
    allSecIds.forEach(secId => {
      const secSched = DB.getSchedule(secId);
      Object.entries(secSched).forEach(([key, cell]) => {
        if (cell.teacherId === teacherId) {
          mySched[key] = { subjectId: cell.subjectId, secId };
        }
      });
    });

    const totalPeriods = Object.keys(mySched).length;

    if (!totalPeriods) {
      return `
      <div class="page active" id="page-t-schedule">
        <div class="page-header"><h2>🗓 جدولي الأسبوعي</h2></div>
        <div class="empty-state">
          <div class="empty-icon">🗓</div>
          <p>لم يُعيَّن لك جدول بعد. تواصل مع المدير.</p>
        </div>
      </div>`;
    }

    // احسب ملخص الشعب والمواد
    const mySections = [...new Set(Object.values(mySched).map(s => s.secId))];
    const mySubjects = [...new Set(Object.values(mySched).map(s => s.subjectId))];

    const sectionChips = mySections.map(sid =>
      `<span class="chip blue">${esc(secNames[sid] || sid)}</span>`).join(" ");
    const subjectChips = mySubjects.map(sid =>
      `<span class="chip green">${esc(subjects[sid]?.name || sid)}</span>`).join(" ");

    const headerCells = SCHOOL_DAYS.map(d =>
      `<th class="t-sched-day-head">${d}</th>`).join("");

    const bodyRows = SCHOOL_PERIODS.map(p => {
      const cells = SCHOOL_DAYS.map(d => {
        const slot = mySched[`${d}_${p}`];
        if (!slot) return `<td class="t-sched-empty">—</td>`;
        const sub = subjects[slot.subjectId]?.name || "";
        const sec = secNames[slot.secId] || "";
        return `<td class="t-sched-filled">
          <span class="t-sched-sub">${esc(sub)}</span>
          <span class="t-sched-sec">${esc(sec)}</span>
        </td>`;
      }).join("");
      return `<tr>
        <td class="t-sched-period">حصة ${p}</td>
        ${cells}
      </tr>`;
    }).join("");

    return `
    <div class="page active" id="page-t-schedule">
      <div class="page-header">
        <h2>🗓 جدولي الأسبوعي</h2>
        <span class="chip blue">${totalPeriods} حصة / أسبوع</span>
      </div>

      <div class="card" style="margin-bottom:14px">
        <div class="card-body" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
          <span style="font-weight:700;color:var(--gray-700)">📚 موادي:</span> ${subjectChips}
          <span style="font-weight:700;color:var(--gray-700);margin-right:8px">🏫 شعبي:</span> ${sectionChips}
        </div>
      </div>

      <div class="card">
        <div class="card-body p-0">
          <div class="table-wrapper">
            <table class="t-schedule-table">
              <thead>
                <tr>
                  <th class="t-sched-period-head">الحصة</th>
                  ${headerCells}
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     EXAM SCHEDULE WIDGET - جدول الامتحانات في الرئيسية
     ==================================================== */
  function loadExamWidget() {
    const container = document.getElementById("t-exam-widget");
    if (!container) return;
    const year     = getCurrentYear();
    const today    = todayStr();
    const subjects = DB.getSubjects();
    const classes  = DB.getClasses();

    // جلب الامتحانات القادمة (تاريخ >= اليوم) مرتبة بالتاريخ
    const exams = Object.values(DB.getExamSchedule(year))
      .filter(e => (e.date || "") >= today)
      .sort((a, b) => (a.date || "") > (b.date || "") ? 1 : -1)
      .slice(0, 10); // أقرب 10 امتحانات

    if (!exams.length) {
      container.innerHTML = `<div class="card-body text-center text-muted" style="padding:24px">
        <div style="font-size:32px;margin-bottom:6px">📋</div>
        <p>لا توجد امتحانات قادمة مجدولة</p>
      </div>`;
      return;
    }

    const rows = exams.map(e => {
      const sub  = subjects[e.subjectId] || {};
      const cls  = classes[e.classId]    || {};
      const sev  = EXAM_TERMS.indexOf(e.term) >= 0 ? e.term : (e.term || "—");
      const daysLeft = Math.ceil((new Date(e.date) - new Date(today)) / 86400000);
      const urgency  = daysLeft === 0 ? "red" : daysLeft <= 3 ? "orange" : "blue";
      return `<tr>
        <td style="white-space:nowrap">${formatDate(e.date)}</td>
        <td><strong>${esc(sub.name || "—")}</strong></td>
        <td>${esc(cls.name || "—")}</td>
        <td>${esc(sev)}</td>
        <td style="text-align:center">
          <span class="chip ${urgency} sm">${daysLeft === 0 ? "اليوم" : `${daysLeft} يوم`}</span>
        </td>
        <td style="text-align:center;color:var(--gray-500);font-size:12px">
          ${e.startTime||""}${e.startTime&&e.endTime?" — ":""}${e.endTime||""}
        </td>
      </tr>`;
    }).join("");

    container.innerHTML = `
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>المادة</th>
              <th>الصف</th>
              <th>الفصل</th>
              <th class="text-center">المتبقي</th>
              <th class="text-center">الوقت</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  return {
    renderDashboard, renderGrades, loadGradeTable, saveGrades, saveOneStudent, _onGradeInp, _updateRow,
    renderAttendance, loadAttTable, saveAttendance,
    renderStudents, renderSchedule, loadExamWidget
  };
})();
