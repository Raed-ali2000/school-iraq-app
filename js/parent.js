/* ===================================================
   parent.js - واجهة ولي الأمر
   =================================================== */

const ParentUI = (() => {

  function _getStudent() {
    const user = Auth.currentUser();
    if (!user?.studentId) return null;
    return { id: user.studentId, ...DB.getStudent(user.studentId) };
  }

  /* ====================================================
     DASHBOARD
     ==================================================== */
  function renderDashboard() {
    const student = _getStudent();
    if (!student) return `
      <div class="page active">
        <div class="empty-state">
          <div class="empty-icon">👨‍👩‍👦</div>
          <p>لم يتم ربط حسابك بطالب بعد</p>
          <small>تواصل مع إدارة المدرسة</small>
        </div>
      </div>`;

    const year    = getCurrentYear();
    const cls     = DB.getClass(student.classId);
    const sec     = cls ? DB.getSection(student.classId, student.sectionId) : null;
    const grades  = DB.getStudentGrades(year, student.id);
    const subjects = DB.getSubjects();
    const avg     = calcAverage(grades);
    const pass    = Number(avg) >= PASS_PERCENT;

    // غياب الشهر الحالي
    const attAll = DB.lsGet(LS_KEYS.ATTENDANCE) || {};
    const attYear = attAll[year] || {};
    let absentCount = 0, excusedCount = 0, presentCount = 0;
    Object.values(attYear).forEach(dateData => {
      const status = dateData[student.sectionId]?.[student.id];
      if (status === "absent") absentCount++;
      else if (status === "excused") excusedCount++;
      else if (status === "present") presentCount++;
    });

    return `
    <div class="page active" id="page-p-dashboard">
      <!-- بطاقة الطالب -->
      <div class="card" style="border-right: 4px solid var(--primary)">
        <div class="card-body">
          <div class="flex items-center gap-12">
            <div class="student-avatar" style="width:64px;height:64px;font-size:28px">
              ${student.name?.charAt(0) || "ط"}
            </div>
            <div>
              <div class="fw-bold" style="font-size:20px">${esc(student.name)}</div>
              <div class="text-muted text-sm">${esc(cls?.name || "")} - ${esc(sec?.name || "")}</div>
              <div class="flex gap-8 mt-4">
                <span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span>
                <span class="chip blue">معدل: ${avg}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- إحصائيات الحضور -->
      <div class="stats-grid">
        <div class="stat-card green">
          <div class="stat-icon">✅</div>
          <div class="stat-value">${presentCount}</div>
          <div class="stat-label">أيام حضور</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">❌</div>
          <div class="stat-value">${absentCount}</div>
          <div class="stat-label">أيام غياب</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-icon">📋</div>
          <div class="stat-value">${excusedCount}</div>
          <div class="stat-label">مجاز</div>
        </div>
      </div>

      <!-- ملخص الدرجات -->
      <div class="card">
        <div class="card-header">
          <h3>📝 ملخص الدرجات</h3>
          <button class="btn-secondary btn-sm" onclick="Reports.printStudentCertificate('${student.id}')">🏆 شهادة</button>
        </div>
        <div class="card-body">
          ${Object.keys(subjects).length ? Object.entries(subjects).map(([subId, sub]) => {
            const g     = grades[subId] || {};
            const total = calcTotal(g);
            const pass  = isPass(total);
            const pct   = total;
            return `
            <div style="margin-bottom:14px">
              <div class="flex justify-between items-center mb-4">
                <span class="fw-600">${esc(sub.name)}</span>
                <span class="${pass?'grade-pass':'grade-fail'} fw-bold">${total}/100</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill ${pass?'green':'red'}" style="width:${pct}%"></div>
              </div>
            </div>`;
          }).join("") : `<div class="text-muted">لا توجد درجات بعد</div>`}
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     GRADES PAGE
     ==================================================== */
  function renderGrades() {
    const student = _getStudent();
    if (!student) return `<div class="page active"><div class="empty-state"><div class="empty-icon">📝</div><p>لا يوجد طالب مرتبط</p></div></div>`;

    const year     = getCurrentYear();
    const grades   = DB.getStudentGrades(year, student.id);
    const subjects = DB.getSubjects();
    const cols     = Object.entries(GRADE_SYSTEM);

    return `
    <div class="page active" id="page-p-grades">
      <div class="page-header">
        <h2>📝 الدرجات - ${esc(student.name)}</h2>
        <button class="btn-secondary btn-sm" onclick="Reports.exportStudentGradesExcel('${student.id}')">📊 Excel</button>
      </div>
      <div class="card">
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>المادة</th>
                ${cols.map(([,c]) => `<th>${c.label}<br><small>(/${c.max})</small></th>`).join("")}
                ${GRADE_SHOW_TOTAL ? "<th>المجموع</th>" : ""}
                <th>النتيجة</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(subjects).map(([subId, sub]) => {
                const g     = grades[subId] || {};
                const total = calcTotal(g);
                const pass  = isPass(total);
                return `<tr>
                  <td><strong>${esc(sub.name)}</strong></td>
                  ${cols.map(([k]) => `<td class="text-center">${g[k] !== undefined ? g[k] : "-"}</td>`).join("")}
                  ${GRADE_SHOW_TOTAL ? `<td class="fw-bold ${pass?'grade-pass':'grade-fail'}">${total}</td>` : ""}
                  <td><span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- المعدل العام -->
      <div class="card">
        <div class="card-body">
          <div class="flex justify-between items-center">
            <span class="fw-bold" style="font-size:16px">المعدل العام</span>
            <span class="fw-bold" style="font-size:24px;color:var(--primary)">${calcAverage(grades)}%</span>
          </div>
          <div class="progress-bar mt-8">
            <div class="progress-fill" style="width:${calcAverage(grades)}%"></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     ATTENDANCE PAGE
     ==================================================== */
  function renderAttendance() {
    const student = _getStudent();
    if (!student) return `<div class="page active"><div class="empty-state"><div class="empty-icon">📅</div><p>لا يوجد طالب مرتبط</p></div></div>`;

    const year   = getCurrentYear();
    const attRec = DB.getStudentAttendance(year, student.id, student.sectionId);
    const dates  = Object.keys(attRec).sort().reverse();

    const pCount = Object.values(attRec).filter(v => v === "present").length;
    const aCount = Object.values(attRec).filter(v => v === "absent").length;
    const lCount = Object.values(attRec).filter(v => v === "excused").length;

    return `
    <div class="page active" id="page-p-attendance">
      <div class="page-header">
        <h2>📅 الحضور والغياب - ${esc(student.name)}</h2>
      </div>
      <div class="stats-grid">
        <div class="stat-card green">
          <div class="stat-icon">✅</div><div class="stat-value">${pCount}</div><div class="stat-label">حاضر</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon">❌</div><div class="stat-value">${aCount}</div><div class="stat-label">غائب</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-icon">📋</div><div class="stat-value">${lCount}</div><div class="stat-label">مجاز</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h3>سجل الحضور</h3></div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>التاريخ</th><th>الحالة</th></tr></thead>
            <tbody>
              ${dates.length ? dates.map(date => {
                const status = attRec[date];
                const map = { present: ["✅ حاضر","green"], absent: ["❌ غائب","red"], excused: ["📋 مجاز","blue"] };
                const [label, cls] = map[status] || [status, "gray"];
                return `<tr>
                  <td>${formatDate(date)}</td>
                  <td><span class="chip ${cls}">${label}</span></td>
                </tr>`;
              }).join("") : `<tr><td colspan="2"><div class="empty-state"><div class="empty-icon">📅</div><p>لا يوجد سجلات</p></div></td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }

  /* ====================================================
     NOTIFICATIONS PAGE
     ==================================================== */
  function renderNotifications() {
    const user   = Auth.currentUser();
    const notifs = DB.getNotifs(user.uid);
    const items  = Object.entries(notifs).sort(([,a],[,b]) => new Date(b.date)-new Date(a.date));

    return `
    <div class="page active" id="page-p-notifs">
      <div class="page-header">
        <h2>🔔 الإشعارات</h2>
        ${items.some(([,n]) => !n.read) ? `<button class="btn-secondary btn-sm" onclick="ParentUI.markAllRead()">قراءة الكل</button>` : ""}
      </div>
      <div class="card">
        ${items.length ? items.map(([id, n]) => `
          <div class="notif-item ${n.read?'':'unread'}" onclick="ParentUI.readNotif('${user.uid}','${id}',this)">
            <div class="notif-msg">${esc(n.message)}</div>
            <div class="notif-date">${formatDate(n.date?.split("T")[0])}</div>
          </div>
        `).join("") : `<div class="empty-state"><div class="empty-icon">🔔</div><p>لا يوجد إشعارات</p></div>`}
      </div>
    </div>`;
  }

  async function readNotif(uid, id, el) {
    await DB.markNotifRead(uid, id);
    el.classList.remove("unread");
    App.updateNotifBadge();
  }

  async function markAllRead() {
    const user   = Auth.currentUser();
    const notifs = DB.getNotifs(user.uid);
    for (const id of Object.keys(notifs)) {
      await DB.markNotifRead(user.uid, id);
    }
    App.navigate("notifications");
    App.updateNotifBadge();
  }

  return {
    renderDashboard, renderGrades, renderAttendance,
    renderNotifications, readNotif, markAllRead
  };
})();
