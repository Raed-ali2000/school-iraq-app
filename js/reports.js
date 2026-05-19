/* ===================================================
   reports.js - التقارير وتصدير Excel و PDF
   =================================================== */

const Reports = (() => {

  const settings = () => DB.getSettings();
  const year     = () => getCurrentYear();

  /* ====================================================
     EXCEL - قائمة الطلاب
     ==================================================== */
  function exportStudentsExcel() {
    const students = Object.entries(DB.getStudents());
    const rows = [["#","اسم الطالب","الصف","الشعبة","الجنس","تاريخ الميلاد","تاريخ التسجيل"]];
    students.forEach(([id, s], i) => {
      const cls = DB.getClass(s.classId);
      const sec = cls ? DB.getSection(s.classId, s.sectionId) : null;
      rows.push([i+1, s.name, cls?.name||"", sec?.name||"", s.gender||"", s.birthDate||"", s.enrollDate||""]);
    });
    _exportExcel(rows, "قائمة_الطلاب");
  }

  /* ====================================================
     EXCEL - درجات الشعبة
     ==================================================== */
  function exportGradesExcel(sectionId, subjectId) {
    sectionId = sectionId || document.getElementById("gradeSectionSel")?.value;
    subjectId = subjectId || document.getElementById("gradeSubjectSel")?.value;
    if (!sectionId || !subjectId) { showToast("اختر الشعبة والمادة أولاً","error"); return; }

    const students = DB.getStudentsBySection(sectionId);
    const subject  = DB.getSubject(subjectId);
    const cols     = Object.entries(GRADE_SYSTEM);
    const header   = ["#","اسم الطالب",...cols.map(([,c])=>c.label),"المجموع","النتيجة"];
    const rows     = [header];

    students.forEach((s, i) => {
      const g     = DB.getStudentSubjectGrade(year(), s.id, subjectId);
      const total = calcTotal(g);
      const row   = [i+1, s.name, ...cols.map(([k])=> g[k]??0), total, isPass(total)?"ناجح":"راسب"];
      rows.push(row);
    });
    _exportExcel(rows, `درجات_${subject?.name||""}`);
  }

  /* ====================================================
     EXCEL - درجات المدرس
     ==================================================== */
  function exportTeacherGrades() {
    const teacher   = Auth.currentUser();
    const subjectId = document.getElementById("tGradeSubject")?.value
                   || (teacher.subjectIds?.[0]) || teacher.subjectId;
    const sectionId = document.getElementById("tGradeSec")?.value;
    if (!sectionId || !subjectId) { showToast("اختر الشعبة والمادة أولاً","error"); return; }
    exportGradesExcel(sectionId, subjectId);
  }

  /* ====================================================
     EXCEL - درجات طالب واحد
     ==================================================== */
  function exportStudentGradesExcel(studentId) {
    const student  = DB.getStudent(studentId);
    if (!student) return;
    const grades   = DB.getStudentGrades(year(), studentId);
    const subjects = DB.getSubjects();
    const cols     = Object.entries(GRADE_SYSTEM);
    const header   = ["المادة",...cols.map(([,c])=>c.label),"المجموع","النتيجة"];
    const rows     = [header];
    Object.entries(subjects).forEach(([subId, sub]) => {
      const g = grades[subId] || {};
      const total = calcTotal(g);
      rows.push([sub.name,...cols.map(([k])=>g[k]??0),total,isPass(total)?"ناجح":"راسب"]);
    });
    _exportExcel(rows, `درجات_${student.name}`);
  }

  /* ====================================================
     EXCEL - تقرير الغياب
     ==================================================== */
  function showAttendanceReport() {
    const classes = DB.getClasses();
    openModal("تقرير الغياب", `
      <div class="form-group"><label>اختر الصف</label>
        <select id="repClassSel" onchange="Reports._loadRepSections()">
          <option value="">-- اختر --</option>
          ${Object.entries(classes).map(([cid,c]) => `<option value="${cid}">${esc(c.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group"><label>اختر الشعبة</label>
        <select id="repSecSel"><option value="">-- اختر --</option></select>
      </div>
      <div class="form-row">
        <div class="form-group"><label>من</label><input type="date" id="repFrom"></div>
        <div class="form-group"><label>إلى</label><input type="date" id="repTo"></div>
      </div>
    `, [
      { label: "📊 تصدير Excel", cls: "btn-primary", action: "Reports.exportAttendanceExcel()" },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  function _loadRepSections() {
    const classId = document.getElementById("repClassSel")?.value;
    const sel = document.getElementById("repSecSel");
    if (!sel) return;
    sel.innerHTML = `<option value="">-- اختر --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s]) =>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
  }

  function exportAttendanceExcel(sectionId, from, to) {
    sectionId = sectionId || document.getElementById("repSecSel")?.value || document.getElementById("attSecSel")?.value;
    from      = from || document.getElementById("repFrom")?.value || "";
    to        = to   || document.getElementById("repTo")?.value   || "";
    if (!sectionId) { showToast("اختر الشعبة","error"); return; }

    const students = DB.getStudentsBySection(sectionId);
    const attAll   = DB.lsGet(LS_KEYS.ATTENDANCE) || {};
    const attYear  = attAll[year()] || {};
    let dates      = Object.keys(attYear).sort();
    if (from) dates = dates.filter(d => d >= from);
    if (to)   dates = dates.filter(d => d <= to);

    const header = ["#","اسم الطالب",...dates,"حاضر","غائب","مجاز"];
    const rows   = [header];
    students.forEach((s, i) => {
      let p = 0, a = 0, e = 0;
      const row = [i+1, s.name];
      dates.forEach(d => {
        const status = attYear[d]?.[sectionId]?.[s.id] || "";
        const label  = ATTEND_LABELS[status] || "-";
        row.push(label);
        if (status==="present") p++;
        else if (status==="absent") a++;
        else if (status==="excused") e++;
      });
      row.push(p, a, e);
      rows.push(row);
    });
    closeModalForce();
    _exportExcel(rows, `كشف_الغياب`);
  }

  /* ====================================================
     PDF - شهادة نتائج (بخط عربي صحيح عبر html2canvas)
     ==================================================== */
  function showCertificateOptions() {
    const classes = DB.getClasses();
    openModal("طباعة شهادات النتائج", `
      <div class="form-group"><label>الصف</label>
        <select id="certClass" onchange="Reports._loadCertSections()">
          <option value="">-- اختر --</option>
          ${Object.entries(classes).map(([cid,c])=>`<option value="${cid}">${esc(c.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group"><label>الشعبة</label>
        <select id="certSec"><option value="">-- اختر --</option></select>
      </div>
    `, [
      { label: "🏆 طباعة شهادات الشعبة", cls: "btn-primary", action: "Reports.exportSectionCertificates()" },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  function _loadCertSections() {
    const classId = document.getElementById("certClass")?.value;
    const sel = document.getElementById("certSec");
    if (!sel) return;
    sel.innerHTML = `<option value="">-- اختر --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s])=>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
  }

  function exportSectionCertificates() {
    const sectionId = document.getElementById("certSec")?.value;
    if (!sectionId) { showToast("اختر الشعبة","error"); return; }
    const students = DB.getStudentsBySection(sectionId);
    if (!students.length) { showToast("لا يوجد طلاب","error"); return; }
    closeModalForce();
    // طباعة متسلسلة لتجنب فتح نوافذ كثيرة
    let i = 0;
    const printNext = () => {
      if (i >= students.length) { showToast(`تم تصدير ${students.length} شهادة`, "success"); return; }
      printStudentCertificate(students[i].id).then(() => { i++; setTimeout(printNext, 400); });
    };
    printNext();
  }

  async function printStudentCertificate(studentId) {
    const s = DB.getStudent(studentId);
    if (!s) return;
    const set      = settings();
    const yr       = year();
    const cls      = DB.getClass(s.classId);
    const sec      = cls ? DB.getSection(s.classId, s.sectionId) : null;
    const grades   = DB.getStudentGrades(yr, studentId);
    const subjects = DB.getSubjects();
    const avg      = calcAverage(grades);
    const pass     = Number(avg) >= PASS_PERCENT;
    const cols     = Object.entries(GRADE_SYSTEM);

    // بناء صفوف المواد
    const subjectsRows = Object.entries(subjects).map(([subId, sub]) => {
      const g     = grades[subId] || {};
      const total = calcTotal(g);
      const p     = isPass(total);
      return `<tr style="border-bottom:1px solid #e2e8f0">
        <td style="font-weight:700;text-align:right;padding:7px 10px;background:#f8fafc">${esc(sub.name)}</td>
        ${cols.map(([k]) => `<td style="text-align:center;padding:7px 8px">${g[k] ?? "-"}</td>`).join("")}
        ${GRADE_SHOW_TOTAL ? `<td style="text-align:center;font-weight:800;color:${p?"#059669":"#dc2626"};padding:7px 8px">${total}</td>` : ""}
        <td style="text-align:center;padding:7px 8px">
          <span style="background:${p?"#d1fae5":"#fee2e2"};color:${p?"#059669":"#dc2626"};padding:3px 12px;border-radius:12px;font-weight:700;font-size:12px">${p?"ناجح":"راسب"}</span>
        </td>
      </tr>`;
    }).join("");

    // رأس الجدول كصف عادي لتجنب مشكلة thead/tbody في html2canvas
    const tableHeader = `<tr style="background:#1d4ed8;color:#fff">
      <td style="padding:9px 10px;text-align:right;font-weight:700">المادة</td>
      ${cols.map(([,c]) => `<td style="padding:9px 8px;text-align:center;font-weight:700">${c.label}<br><span style="font-size:10px;opacity:.8">/${c.max}</span></td>`).join("")}
      ${GRADE_SHOW_TOTAL ? `<td style="padding:9px 8px;text-align:center;font-weight:700">المجموع</td>` : ""}
      <td style="padding:9px 8px;text-align:center;font-weight:700">النتيجة</td>
    </tr>`;

    const certHTML = `
    <div style="width:794px;padding:36px 48px;background:#fff;font-family:'Cairo','Segoe UI',sans-serif;direction:rtl;color:#1e293b;box-sizing:border-box">

      <!-- ترويسة -->
      <div style="text-align:center;border-bottom:3px solid #1d4ed8;padding-bottom:18px;margin-bottom:20px">
        <div style="font-size:30px;margin-bottom:5px">${set.logo || "🏫"}</div>
        <div style="font-size:22px;font-weight:800;color:#1d4ed8">${esc(set.schoolName)}</div>
        <div style="font-size:13px;color:#64748b;margin-top:3px">وزارة التربية - جمهورية العراق</div>
        <div style="font-size:17px;font-weight:700;margin-top:10px;color:#1e293b">شهادة النتائج السنوية</div>
        <div style="font-size:12px;color:#64748b;margin-top:2px">السنة الدراسية ${yr}</div>
      </div>

      <!-- بيانات الطالب -->
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;background:#f1f5f9;border-radius:10px;padding:14px 16px;margin-bottom:20px">
        <div>
          <div style="font-size:10px;color:#64748b;margin-bottom:2px">اسم الطالب</div>
          <div style="font-weight:700;font-size:14px">${esc(s.name)}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;margin-bottom:2px">الصف / الشعبة</div>
          <div style="font-weight:700;font-size:14px">${esc(cls?.name||"")} - ${esc(sec?.name||"")}</div>
        </div>
        <div>
          <div style="font-size:10px;color:#64748b;margin-bottom:2px">الجنس</div>
          <div style="font-weight:700;font-size:14px">${s.gender||"-"}</div>
        </div>
      </div>

      <!-- جدول الدرجات - بدون thead/tbody لتجنب مشكلة RTL في html2canvas -->
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px;border:1px solid #e2e8f0">
        <tbody>
          ${tableHeader}
          ${subjectsRows}
        </tbody>
      </table>

      <!-- النتيجة الكلية -->
      <div style="display:flex;justify-content:space-between;align-items:center;background:${pass?"#ecfdf5":"#fef2f2"};border:2px solid ${pass?"#059669":"#dc2626"};border-radius:10px;padding:14px 22px">
        <div>
          <div style="font-size:11px;color:#64748b">المعدل العام</div>
          <div style="font-size:26px;font-weight:900;color:#1d4ed8">${avg}%</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:32px;margin-bottom:4px">${pass ? "✅" : "❌"}</div>
          <div style="font-size:20px;font-weight:900;color:${pass?"#059669":"#dc2626"}">${pass ? "ناجح" : "راسب"}</div>
        </div>
      </div>

      <!-- توقيع -->
      <div style="display:flex;justify-content:space-between;margin-top:32px;padding-top:18px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b">
        <div style="text-align:center">
          <div style="margin-bottom:28px">توقيع مدير المدرسة</div>
          <div style="border-top:1px solid #94a3b8;width:140px;margin:0 auto"></div>
        </div>
        <div style="text-align:center;color:#94a3b8;font-size:11px">
          <div>تاريخ الإصدار</div>
          <div style="margin-top:4px">${new Date().toLocaleDateString("ar-IQ")}</div>
        </div>
        <div style="text-align:center">
          <div style="margin-bottom:28px">الختم الرسمي</div>
          <div style="border-top:1px solid #94a3b8;width:140px;margin:0 auto"></div>
        </div>
      </div>
    </div>`;

    // وضع العنصر داخل نافذة العرض (مخفي بصرياً) حتى يرسمه المتصفح بالكامل
    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed", "top:0", "left:0", "z-index:99999",
      "opacity:0", "pointer-events:none", "overflow:visible"
    ].join(";");
    container.innerHTML = certHTML;
    document.body.appendChild(container);

    try {
      if (!window.html2canvas) {
        showToast("مكتبة html2canvas لم تُحمَّل بعد، انتظر لحظة", "warning");
        return;
      }
      if (!window.jspdf) {
        showToast("مكتبة jsPDF لم تُحمَّل بعد", "warning");
        return;
      }

      showToast("جاري توليد PDF...", "info");

      // انتظر حتى يرسم المتصفح العنصر كاملاً
      await new Promise(r => setTimeout(r, 200));

      const el = container.firstElementChild;
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        scrollX: 0,
        scrollY: 0
      });

      const { jsPDF } = window.jspdf;
      const doc  = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pdfW = doc.internal.pageSize.getWidth();    // 210mm
      const pdfH = doc.internal.pageSize.getHeight();   // 297mm

      // حساب عدد بكسلات الـ canvas لكل صفحة A4
      const pageHeightPx = Math.floor(canvas.width * pdfH / pdfW);
      const totalPages   = Math.ceil(canvas.height / pageHeightPx);

      for (let i = 0; i < totalPages; i++) {
        if (i > 0) doc.addPage();

        const srcY   = i * pageHeightPx;
        const srcH   = Math.min(pageHeightPx, canvas.height - srcY);

        // قص شريحة الصفحة من الـ canvas
        const pageCanvas = document.createElement("canvas");
        pageCanvas.width  = canvas.width;
        pageCanvas.height = srcH;
        pageCanvas.getContext("2d").drawImage(
          canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH
        );

        const sliceH  = srcH * pdfW / canvas.width;
        doc.addImage(pageCanvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, pdfW, sliceH);
      }

      doc.save(`شهادة_${s.name}.pdf`);
      showToast(`تم تصدير شهادة ${s.name}`, "success");
    } catch(e) {
      showToast("خطأ في توليد PDF: " + e.message, "error");
      console.error(e);
    } finally {
      document.body.removeChild(container);
    }
  }

  /* ====================================================
     PDF - كشف درجات طالب
     ==================================================== */
  function showStudentReport(studentId) {
    const s = DB.getStudent(studentId);
    if (!s) return;
    const yr  = year();
    const cls = DB.getClass(s.classId);
    const sec = cls ? DB.getSection(s.classId, s.sectionId) : null;
    const grades   = DB.getStudentGrades(yr, studentId);
    const subjects = DB.getSubjects();
    const avg  = calcAverage(grades);
    const pass = Number(avg) >= PASS_PERCENT;
    const cols = Object.entries(GRADE_SYSTEM);

    const attRec = DB.getStudentAttendance(yr, studentId, s.sectionId);
    const pCount = Object.values(attRec).filter(v=>v==="present").length;
    const aCount = Object.values(attRec).filter(v=>v==="absent").length;

    openModal(`تقرير ${esc(s.name)}`, `
      <div class="flex items-center gap-12 mb-16">
        <div class="student-avatar" style="width:56px;height:56px;font-size:24px">${esc(s.name?.charAt(0))}</div>
        <div>
          <div class="fw-bold" style="font-size:18px">${esc(s.name)}</div>
          <div class="text-muted">${esc(cls?.name||"")} - ${esc(sec?.name||"")}</div>
          <div class="flex gap-8 mt-4">
            <span class="chip ${pass?'green':'red'}">${pass?'ناجح':'راسب'}</span>
            <span class="chip blue">معدل ${avg}%</span>
          </div>
        </div>
      </div>
      <div class="stats-grid mb-16">
        <div class="stat-card green"><div class="stat-value">${pCount}</div><div class="stat-label">أيام حضور</div></div>
        <div class="stat-card red"><div class="stat-value">${aCount}</div><div class="stat-label">أيام غياب</div></div>
      </div>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr><th>المادة</th>${cols.map(([,c])=>`<th>${c.label}</th>`).join("")}${GRADE_SHOW_TOTAL?"<th>المجموع</th>":""}<th>النتيجة</th></tr>
          </thead>
          <tbody>
            ${Object.entries(subjects).map(([subId,sub]) => {
              const g = grades[subId] || {};
              const total = calcTotal(g);
              const p = isPass(total);
              return `<tr>
                <td><strong>${esc(sub.name)}</strong></td>
                ${cols.map(([k]) => `<td class="text-center">${g[k]??"-"}</td>`).join("")}
                ${GRADE_SHOW_TOTAL?`<td class="fw-bold ${p?'grade-pass':'grade-fail'}">${total}</td>`:""}
                <td><span class="chip ${p?'green':'red'}">${p?'ناجح':'راسب'}</span></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `, [
      { label: "🏆 شهادة PDF", cls: "btn-primary", action: `Reports.printStudentCertificate('${studentId}')` },
      { label: "📊 Excel", cls: "btn-secondary", action: `Reports.exportStudentGradesExcel('${studentId}')` },
      { label: "إغلاق", cls: "btn-secondary", action: "closeModalForce()" }
    ], "xl");
  }

  function showGradeReportOptions() {
    const classes = DB.getClasses();
    openModal("تصدير كشف الدرجات", `
      <div class="form-group"><label>الصف</label>
        <select id="expClass" onchange="Reports._loadExpSections()">
          <option value="">-- اختر --</option>
          ${Object.entries(classes).map(([cid,c])=>`<option value="${cid}">${esc(c.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group"><label>الشعبة</label>
        <select id="expSec"><option value="">-- اختر --</option></select>
      </div>
      <div class="form-group"><label>المادة</label>
        <select id="expSub">
          <option value="">-- اختر --</option>
          ${Object.entries(DB.getSubjects()).map(([id,s])=>`<option value="${id}">${esc(s.name)}</option>`).join("")}
        </select>
      </div>
    `, [
      { label: "📊 Excel", cls: "btn-primary", action: "Reports._expGradesGo()" },
      { label: "إلغاء", cls: "btn-secondary", action: "closeModalForce()" }
    ]);
  }

  function _loadExpSections() {
    const classId = document.getElementById("expClass")?.value;
    const sel = document.getElementById("expSec");
    if (!sel) return;
    sel.innerHTML = `<option value="">-- اختر --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s])=>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
  }

  function _expGradesGo() {
    const sectionId = document.getElementById("expSec")?.value;
    const subjectId = document.getElementById("expSub")?.value;
    if (!sectionId || !subjectId) { showToast("اختر الشعبة والمادة","error"); return; }
    closeModalForce();
    exportGradesExcel(sectionId, subjectId);
  }

  /* ====================================================
     EXCEL IMPORT - استيراد الطلاب من Excel
     ==================================================== */
  // بيانات معلقة للاستيراد
  let _importData = [];

  function showImportModal() {
    const classes = DB.getClasses();
    openModal("📥 استيراد طلاب من Excel", `
      <div style="background:var(--brand-50);border:1px solid var(--brand-200);border-radius:8px;padding:12px 16px;margin-bottom:16px">
        <div class="fw-700 mb-2">📋 تعليمات الاستيراد</div>
        <div class="text-sm text-muted">يجب أن يحتوي الملف على الأعمدة التالية بالترتيب:</div>
        <div class="text-sm fw-700" style="margin-top:6px;color:var(--primary)">الاسم الكامل | الجنس (ذكر/أنثى) | تاريخ الميلاد (YYYY-MM-DD)</div>
        <button class="btn-ghost btn-sm mt-8" onclick="Reports.downloadTemplate()">⬇ تنزيل قالب Excel</button>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>الصف</label>
          <select id="impClass" onchange="Reports._loadImpSections()">
            <option value="">-- اختر الصف --</option>
            ${Object.entries(classes).map(([cid,c])=>`<option value="${cid}">${esc(c.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>الشعبة</label>
          <select id="impSection"><option value="">-- اختر الشعبة --</option></select>
        </div>
      </div>
      <div class="form-group">
        <label>ملف Excel (.xlsx أو .xls)</label>
        <input type="file" id="impFile" accept=".xlsx,.xls" onchange="Reports.previewImport()">
      </div>
      <div id="importPreview"></div>
    `, [
      { label: "✅ استيراد الآن", cls: "btn-primary",   action: "Reports.confirmImport()" },
      { label: "إلغاء",          cls: "btn-secondary", action: "closeModalForce()" }
    ], "lg");
  }

  function _loadImpSections() {
    const classId = document.getElementById("impClass")?.value;
    const sel = document.getElementById("impSection");
    if (!sel) return;
    sel.innerHTML = `<option value="">-- اختر الشعبة --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s])=>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
  }

  function downloadTemplate() {
    const rows = [
      ["الاسم الكامل", "الجنس", "تاريخ الميلاد"],
      ["أحمد محمد علي", "ذكر", "2008-05-12"],
      ["فاطمة حسين كريم", "أنثى", "2009-03-22"]
    ];
    _exportExcel(rows, "قالب_استيراد_الطلاب");
  }

  function previewImport() {
    const file = document.getElementById("impFile")?.files?.[0];
    const preview = document.getElementById("importPreview");
    if (!preview) return;
    _importData = [];
    if (!file) { preview.innerHTML = ""; return; }

    if (!window.XLSX) { showToast("مكتبة Excel لم تُحمَّل بعد","warning"); return; }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb   = XLSX.read(e.target.result, { type: "binary" });
        const ws   = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });

        if (data.length < 2) {
          preview.innerHTML = `<div class="field-error">الملف فارغ أو لا يحتوي على بيانات</div>`;
          return;
        }

        // تخطي صف العناوين
        _importData = data.slice(1).filter(row => row[0]?.toString().trim()).map(row => ({
          name:      row[0]?.toString().trim() || "",
          gender:    row[1]?.toString().trim() || "ذكر",
          birthDate: row[2]?.toString().trim() || ""
        }));

        if (!_importData.length) {
          preview.innerHTML = `<div class="field-error">لا يوجد بيانات صالحة في الملف</div>`;
          return;
        }

        // معاينة أول 5 صفوف
        const previewRows = _importData.slice(0, 5).map((r, i) => `
          <tr>
            <td>${i+1}</td>
            <td>${r.name ? esc(r.name) : '<span class="field-error">فارغ</span>'}</td>
            <td>${esc(r.gender)}</td>
            <td>${r.birthDate || "-"}</td>
          </tr>`).join("");

        preview.innerHTML = `
          <div style="margin-top:12px">
            <div class="fw-700 mb-8">معاينة (${_importData.length} طالب سيتم استيرادهم)</div>
            <div class="table-wrapper">
              <table>
                <thead><tr><th>#</th><th>الاسم</th><th>الجنس</th><th>تاريخ الميلاد</th></tr></thead>
                <tbody>${previewRows}</tbody>
              </table>
            </div>
            ${_importData.length > 5 ? `<div class="text-muted text-sm mt-4">... و ${_importData.length - 5} طالب آخر</div>` : ""}
          </div>`;
      } catch(err) {
        preview.innerHTML = `<div class="field-error">خطأ في قراءة الملف: ${err.message}</div>`;
      }
    };
    reader.readAsBinaryString(file);
  }

  async function confirmImport() {
    const classId   = document.getElementById("impClass")?.value;
    const sectionId = document.getElementById("impSection")?.value;

    if (!classId)   { showToast("اختر الصف أولاً", "error");   return; }
    if (!sectionId) { showToast("اختر الشعبة أولاً", "error"); return; }
    if (!_importData.length) { showToast("لا يوجد بيانات للاستيراد", "error"); return; }

    let imported = 0, skipped = 0;
    const existingNames = DB.getStudentsBySection(sectionId).map(s => s.name.trim());

    for (const row of _importData) {
      if (!row.name) { skipped++; continue; }
      // تخطي المكررين في نفس الشعبة
      if (existingNames.includes(row.name)) { skipped++; continue; }
      const id = genId("stu");
      await DB.saveStudent(id, {
        name: row.name, gender: row.gender,
        birthDate: row.birthDate, classId, sectionId,
        parentUID: "", enrollDate: todayStr()
      });
      imported++;
    }

    _importData = [];
    closeModalForce();
    showToast(`تم استيراد ${imported} طالب${skipped ? ` (تجاهل ${skipped} مكرر)` : ""}`, "success");
    App.navigate("students");
  }

  /* ====================================================
     ACADEMIC HISTORY - السجل الأكاديمي عبر السنوات
     ==================================================== */
  function showAcademicHistory(studentId) {
    const s = DB.getStudent(studentId);
    if (!s) return;
    const allGrades = DB.lsGet(LS_KEYS.GRADES) || {};
    const years     = Object.keys(allGrades).sort();
    const subjects  = DB.getSubjects();
    const cls       = DB.getClass(s.classId);
    const sec       = cls ? DB.getSection(s.classId, s.sectionId) : null;

    if (!years.length) {
      openModal(`السجل الأكاديمي - ${esc(s.name)}`,
        `<div class="empty-state"><div class="empty-icon">📚</div><p>لا يوجد سجل أكاديمي بعد</p></div>`,
        [{ label: "إغلاق", cls: "btn-secondary", action: "closeModalForce()" }], "lg");
      return;
    }

    const yearTabs = years.map((yr, i) =>
      `<button class="btn-sm ${i===years.length-1?'btn-primary':'btn-ghost'}"
               onclick="Reports._showYearGrades('${studentId}','${yr}',this)">
         ${yr}
       </button>`).join("");

    const lastYear  = years[years.length - 1];
    const yearTable = _buildYearGradeTable(studentId, lastYear, subjects);

    openModal(`📚 السجل الأكاديمي - ${esc(s.name)}`, `
      <div class="flex items-center gap-12 mb-12">
        <div>
          <div class="fw-bold" style="font-size:16px">${esc(s.name)}</div>
          <div class="text-muted text-sm">${esc(cls?.name||"")} - ${esc(sec?.name||"")}</div>
        </div>
      </div>
      <div class="flex gap-8 mb-12" id="yearTabsRow">${yearTabs}</div>
      <div id="historyYearContent">${yearTable}</div>
    `, [
      { label: "إغلاق", cls: "btn-secondary", action: "closeModalForce()" }
    ], "xl");
  }

  function _showYearGrades(studentId, yr, btn) {
    // تحديث الأزرار
    btn.closest("#yearTabsRow")?.querySelectorAll("button").forEach(b => {
      b.className = "btn-sm btn-ghost";
    });
    btn.className = "btn-sm btn-primary";
    const subjects = DB.getSubjects();
    const container = document.getElementById("historyYearContent");
    if (container) container.innerHTML = _buildYearGradeTable(studentId, yr, subjects);
  }

  function _buildYearGradeTable(studentId, yr, subjects) {
    const grades  = (DB.lsGet(LS_KEYS.GRADES) || {})[yr]?.[studentId] || {};
    const cols    = Object.entries(GRADE_SYSTEM);
    const entries = Object.entries(subjects);
    if (!entries.length) return `<div class="empty-state"><p>لا توجد مواد</p></div>`;

    let passCount = 0, totalAvg = 0;
    const rows = entries.map(([subId, sub]) => {
      const g     = grades[subId] || {};
      const total = calcTotal(g);
      const p     = isPass(total);
      if (p) passCount++;
      totalAvg += total;
      return `<tr>
        <td><strong>${esc(sub.name)}</strong></td>
        ${cols.map(([k])=>`<td class="text-center">${g[k]??"-"}</td>`).join("")}
        ${GRADE_SHOW_TOTAL?`<td class="fw-bold ${p?'grade-pass':'grade-fail'} text-center">${total}</td>`:""}
        <td class="text-center"><span class="chip ${p?'green':'red'} sm">${p?"ناجح":"راسب"}</span></td>
      </tr>`;
    }).join("");

    const avg  = entries.length ? Math.round(totalAvg / entries.length) : 0;
    const pass = Number(avg) >= PASS_PERCENT;

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <span class="fw-700 text-muted">السنة الدراسية ${yr}</span>
        <div class="flex gap-8">
          <span class="chip blue">معدل ${avg}%</span>
          <span class="chip ${pass?'green':'red'}">${pass?"ناجح":"راسب"}</span>
        </div>
      </div>
      <div class="table-wrapper">
        <table>
          <thead>
            <tr><th>المادة</th>${cols.map(([,c])=>`<th>${c.label}</th>`).join("")}${GRADE_SHOW_TOTAL?"<th>المجموع</th>":""}<th>النتيجة</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  /* ====================================================
     ADVANCED STATS - الإحصائيات المتقدمة
     ==================================================== */
  function renderAdvancedStats() {
    const students = DB.getStudents();
    const classes  = DB.getClasses();
    const subjects = DB.getSubjects();
    const yr       = year();
    const grades   = DB.getGrades(yr);

    // قائمة الأوائل (أعلى 5 معدلات)
    const studentAvgs = Object.entries(students).map(([sid, s]) => ({
      id: sid, name: s.name,
      avg: Number(calcAverage(grades[sid] || {})),
      classId: s.classId
    })).sort((a, b) => b.avg - a.avg);

    const top5     = studentAvgs.slice(0, 5);
    const bottom5  = studentAvgs.filter(s => s.avg > 0).slice(-5).reverse();

    // إحصائيات الغياب - أكثر الطلاب غياباً
    const attAll  = DB.lsGet(LS_KEYS.ATTENDANCE) || {};
    const attYear = attAll[yr] || {};
    const absentCounts = {};
    Object.values(attYear).forEach(dateRec => {
      Object.values(dateRec).forEach(secRec => {
        Object.entries(secRec).forEach(([sid, st]) => {
          if (st === "absent") absentCounts[sid] = (absentCounts[sid]||0) + 1;
        });
      });
    });
    const mostAbsent = Object.entries(absentCounts)
      .sort(([,a],[,b]) => b - a).slice(0, 5)
      .map(([sid, cnt]) => ({ name: students[sid]?.name||sid, count: cnt }));

    // نسبة النجاح لكل صف
    const classStats = Object.entries(classes).map(([cid, cls]) => {
      const secs     = Object.keys(cls.sections || {});
      const studs    = secs.flatMap(sid => DB.getStudentsBySection(sid));
      const passCount = studs.filter(s => Number(calcAverage(grades[s.id]||{})) >= PASS_PERCENT).length;
      return { name: cls.name, pass: passCount, total: studs.length,
               rate: studs.length ? Math.round(passCount/studs.length*100) : 0 };
    });

    // نسبة النجاح لكل مادة
    const subjectStats = Object.entries(subjects).map(([subId, sub]) => {
      const allStu = Object.entries(students);
      let pass = 0, total = 0;
      allStu.forEach(([sid]) => {
        const g = grades[sid]?.[subId];
        if (g) { total++; if (isPass(calcTotal(g))) pass++; }
      });
      return { name: sub.name, pass, total, rate: total ? Math.round(pass/total*100) : 0 };
    });

    return `
    <div class="page active" id="page-stats">
      <div class="page-header"><h2>📈 الإحصائيات المتقدمة</h2></div>

      <!-- الأوائل والأكثر غياباً -->
      <div class="charts-grid mb-4">
        <div class="chart-box">
          <div class="chart-box-title">🏆 الطلاب الأوائل (أعلى معدل)</div>
          <ul class="top-list">
            ${top5.length ? top5.map((s,i) => `
              <li>
                <span class="top-rank ${i===0?'gold':i===1?'silver':i===2?'bronze':''}">${i+1}</span>
                <span>${esc(s.name)}</span>
                <span class="top-score">${s.avg}%</span>
              </li>`).join("") : "<li>لا توجد بيانات</li>"}
          </ul>
        </div>
        <div class="chart-box">
          <div class="chart-box-title">⚠ الأكثر غياباً</div>
          <ul class="top-list">
            ${mostAbsent.length ? mostAbsent.map((s,i) => `
              <li>
                <span class="top-rank">${i+1}</span>
                <span>${esc(s.name)}</span>
                <span class="top-score" style="color:var(--danger)">${s.count} يوم</span>
              </li>`).join("") : "<li>لا توجد بيانات غياب</li>"}
          </ul>
        </div>
      </div>

      <!-- نسبة النجاح لكل صف -->
      <div class="card mb-4">
        <div class="card-header"><h3>📊 نسبة النجاح حسب الصف</h3></div>
        <div class="card-body">
          <canvas id="classPassChart" style="max-height:250px"></canvas>
        </div>
      </div>

      <!-- نسبة النجاح لكل مادة -->
      <div class="card mb-4">
        <div class="card-header"><h3>📚 نسبة النجاح حسب المادة</h3></div>
        <div class="card-body">
          <canvas id="subjectPassChart" style="max-height:250px"></canvas>
        </div>
      </div>

      <!-- إجمالي النجاح والرسوب -->
      <div class="charts-grid">
        <div class="chart-box">
          <div class="chart-box-title">الإجمالي العام</div>
          <canvas id="totalPassChart" style="max-height:220px"></canvas>
        </div>
        <div class="chart-box">
          <div class="chart-box-title">أقل المواد نجاحاً</div>
          <ul class="top-list">
            ${subjectStats.sort((a,b)=>a.rate-b.rate).slice(0,5).map(s => `
              <li>
                <span>${esc(s.name)}</span>
                <span class="top-score" style="color:${s.rate<50?'var(--danger)':'var(--warning)'}">${s.rate}%</span>
              </li>`).join("") || "<li>لا توجد بيانات</li>"}
          </ul>
        </div>
      </div>

      <!-- بيانات للرسوم البيانية (مخفية) -->
      <script id="statsData" type="application/json">${JSON.stringify({
        classStats, subjectStats,
        totalPass: studentAvgs.filter(s=>s.avg>=PASS_PERCENT).length,
        totalFail: studentAvgs.filter(s=>s.avg<PASS_PERCENT && s.avg>0).length
      })}</script>
    </div>`;
  }

  function initAdvancedCharts() {
    try {
      const dataEl = document.getElementById("statsData");
      if (!dataEl || !window.Chart) return;
      const data = JSON.parse(dataEl.textContent);

      // رسم بياني: نسبة النجاح حسب الصف
      const cc = document.getElementById("classPassChart");
      if (cc && data.classStats.length) {
        new Chart(cc, {
          type: "bar",
          data: {
            labels: data.classStats.map(c=>c.name),
            datasets: [
              { label: "ناجح", data: data.classStats.map(c=>c.pass),
                backgroundColor: "#16a34a" },
              { label: "راسب", data: data.classStats.map(c=>c.total-c.pass),
                backgroundColor: "#dc2626" }
            ]
          },
          options: { responsive: true, plugins: { legend: { position: "bottom" } },
            scales: { x: { stacked: true }, y: { stacked: true } } }
        });
      }

      // رسم بياني: نسبة النجاح حسب المادة
      const sc = document.getElementById("subjectPassChart");
      if (sc && data.subjectStats.length) {
        new Chart(sc, {
          type: "bar",
          data: {
            labels: data.subjectStats.map(s=>s.name),
            datasets: [{
              label: "نسبة النجاح %",
              data: data.subjectStats.map(s=>s.rate),
              backgroundColor: data.subjectStats.map(s => s.rate>=50?"#2563eb":"#f59e0b")
            }]
          },
          options: { responsive: true, indexAxis: "y",
            plugins: { legend: { display: false } },
            scales: { x: { max: 100 } } }
        });
      }

      // رسم دائري: إجمالي
      const tc = document.getElementById("totalPassChart");
      if (tc) {
        new Chart(tc, {
          type: "doughnut",
          data: {
            labels: ["ناجح", "راسب"],
            datasets: [{ data: [data.totalPass, data.totalFail],
              backgroundColor: ["#16a34a", "#dc2626"] }]
          },
          options: { responsive: true, plugins: { legend: { position: "bottom" } } }
        });
      }
    } catch(e) { console.warn("Charts error:", e); }
  }

  /* ====================================================
     SECTION RESULTS - نتائج الشعبة الكاملة
     ==================================================== */

  // كاش النتائج للتصدير
  let _resCache = { results: [], subjects: [], cls: null, sec: null };

  function renderSectionResults() {
    const classes = DB.getClasses();
    return `
    <div class="page active" id="page-section-results">
      <div class="page-header"><h2>📋 نتائج الشعبة</h2></div>

      <!-- محدد الصف والشعبة -->
      <div class="card mb-4">
        <div class="card-body" style="padding:16px">
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0">
              <label>الصف</label>
              <select id="resClassSel" onchange="Reports._loadResSections()">
                <option value="">-- اختر الصف --</option>
                ${Object.entries(classes).map(([cid,c])=>`<option value="${cid}">${esc(c.name)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0">
              <label>الشعبة</label>
              <select id="resSectionSel" onchange="Reports.loadSectionResults()">
                <option value="">-- اختر الشعبة --</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- منطقة النتائج -->
      <div id="sectionResultsArea">
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>اختر الصف والشعبة لعرض النتائج</p>
        </div>
      </div>
    </div>`;
  }

  function _loadResSections() {
    const classId = document.getElementById("resClassSel")?.value;
    const sel = document.getElementById("resSectionSel");
    if (!sel) return;
    sel.innerHTML = `<option value="">-- اختر الشعبة --</option>` +
      (classId ? Object.entries(DB.getSections(classId)).map(([sid,s])=>
        `<option value="${sid}">${esc(s.name)}</option>`).join("") : "");
    // مسح النتائج القديمة
    const area = document.getElementById("sectionResultsArea");
    if (area) area.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>اختر الشعبة لعرض النتائج</p></div>`;
  }

  function loadSectionResults() {
    const sectionId = document.getElementById("resSectionSel")?.value;
    const classId   = document.getElementById("resClassSel")?.value;
    const area      = document.getElementById("sectionResultsArea");
    if (!area) return;

    if (!sectionId) {
      area.innerHTML = `<div class="empty-state"><div class="empty-icon">📋</div><p>اختر الشعبة لعرض النتائج</p></div>`;
      return;
    }

    const students       = DB.getStudentsBySection(sectionId);
    const subjectEntries = Object.entries(DB.getSubjects());
    const yr             = year();
    const cls            = DB.getClass(classId);
    const sec            = cls ? DB.getSection(classId, sectionId) : null;

    if (!students.length) {
      area.innerHTML = `<div class="empty-state"><div class="empty-icon">👥</div><p>لا يوجد طلاب في هذه الشعبة</p></div>`;
      return;
    }

    // احسب نتيجة كل طالب
    const results = students.map(s => {
      const grades    = DB.getStudentGrades(yr, s.id);
      const subTotals = subjectEntries.map(([subId]) => {
        const g     = grades[subId] || {};
        const total = calcTotal(g);
        return { subId, total, pass: isPass(total) };
      });
      const sum          = subTotals.reduce((acc, st) => acc + st.total, 0);
      const avg          = subjectEntries.length ? Math.round(sum / subjectEntries.length) : 0;
      const failedSubs   = subTotals.filter(st => !st.pass).length;
      // ناجح: المعدل >= 50% + لم يرسب في أكثر من مادتين
      const pass         = avg >= PASS_PERCENT && failedSubs <= 2;
      const statusLabel  = failedSubs === 0 ? "ناجح" : failedSubs <= 2 ? "إكمال" : "راسب";
      const statusClass  = failedSubs === 0 ? "green" : failedSubs <= 2 ? "orange" : "red";
      return { ...s, subTotals, sum, avg, pass, failedSubs, statusLabel, statusClass };
    }).sort((a, b) => b.avg - a.avg);

    // إضافة الترتيب
    results.forEach((r, i) => { r.rank = i + 1; });

    // حفظ في الكاش
    _resCache = { results, subjects: subjectEntries, cls, sec, yr, sectionId, classId };

    // إحصائيات
    const passCount = results.filter(r => r.failedSubs === 0).length;
    const ikmCount  = results.filter(r => r.failedSubs > 0 && r.failedSubs <= 2).length;
    const failCount = results.filter(r => r.failedSubs > 2).length;
    const passRate  = results.length ? Math.round(passCount / results.length * 100) : 0;
    const top       = results[0];

    // بناء رؤوس المواد
    const subHeaders = subjectEntries.map(([,sub]) =>
      `<th class="text-center" style="min-width:80px">${esc(sub.name)}<br><small class="text-muted">/100</small></th>`).join("");

    // بناء صفوف الجدول
    const rows = results.map(r => {
      const subCells = r.subTotals.map(st =>
        `<td class="text-center fw-bold ${st.pass ? 'grade-pass' : 'grade-fail'}">${st.total}</td>`
      ).join("");
      return `<tr>
        <td class="text-center fw-bold" style="color:var(--primary)">${r.rank}</td>
        <td style="font-weight:700;min-width:160px">${esc(r.name)}</td>
        ${subCells}
        <td class="text-center fw-bold">${r.sum}</td>
        <td class="text-center fw-bold ${r.avg >= PASS_PERCENT ? 'grade-pass' : 'grade-fail'}">${r.avg}%</td>
        <td class="text-center">
          <span class="chip ${r.statusClass} sm">${r.statusLabel}</span>
        </td>
        <td class="text-center">
          <button class="btn-ghost btn-xs" onclick="Reports.showStudentReport('${r.id}')" title="تفاصيل الطالب">👁</button>
        </td>
      </tr>`;
    }).join("");

    area.innerHTML = `
      <!-- ملخص النتائج -->
      <div class="results-summary-bar">
        <div class="res-stat blue">
          <div class="res-stat-value">${results.length}</div>
          <div class="res-stat-label">إجمالي الطلاب</div>
        </div>
        <div class="res-stat green">
          <div class="res-stat-value">${passCount}</div>
          <div class="res-stat-label">ناجح</div>
        </div>
        <div class="res-stat orange">
          <div class="res-stat-value">${ikmCount}</div>
          <div class="res-stat-label">إكمال (1-2 مادة)</div>
        </div>
        <div class="res-stat red">
          <div class="res-stat-value">${failCount}</div>
          <div class="res-stat-label">راسب</div>
        </div>
        <div class="res-stat purple">
          <div class="res-stat-value">${passRate}%</div>
          <div class="res-stat-label">نسبة النجاح</div>
        </div>
        ${top ? `<div class="res-stat gold">
          <div class="res-stat-value" style="font-size:13px;line-height:1.2">${esc(top.name)}</div>
          <div class="res-stat-label">🥇 الأول — ${top.avg}%</div>
        </div>` : ""}
      </div>

      <!-- أزرار التصدير -->
      <div class="results-actions">
        <div class="text-muted text-sm">
          <strong>${esc(cls?.name||"")} — ${esc(sec?.name||"")}</strong> | السنة الدراسية ${yr}
          | ${results.length} طالب
        </div>
        <div class="flex gap-8">
          <button class="btn-secondary btn-sm" onclick="Reports.exportSectionResultsExcel()">📊 Excel</button>
          <button class="btn-primary btn-sm" onclick="Reports.printSectionResultsPDF()">🖨 طباعة PDF</button>
        </div>
      </div>

      <!-- جدول النتائج -->
      <div class="card">
        <div class="table-wrapper" style="overflow-x:auto">
          <table id="sectionResultsTable">
            <thead>
              <tr style="background:var(--primary);color:#fff">
                <th class="text-center">الترتيب</th>
                <th>اسم الطالب</th>
                ${subHeaders}
                <th class="text-center">المجموع الكلي</th>
                <th class="text-center">المعدل</th>
                <th class="text-center">النتيجة</th>
                <th class="text-center"></th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
            <!-- صف الملاحظات -->
            <tfoot>
              <tr style="background:var(--gray-50);font-size:12px;color:var(--gray-500)">
                <td colspan="${subjectEntries.length + 5}" style="padding:8px 12px;text-align:right">
                  ملاحظة: الإكمال = رسوب في مادة أو مادتين مع معدل عام ≥ 50% | الراسب = رسوب في 3 مواد أو أكثر
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>`;
  }

  function exportSectionResultsExcel() {
    const { results, subjects, cls, sec, yr } = _resCache;
    if (!results.length) { showToast("لا توجد بيانات للتصدير", "error"); return; }

    const subHeaders = subjects.map(([,s]) => s.name);
    const header = ["الترتيب", "اسم الطالب", ...subHeaders, "المجموع الكلي", "المعدل %", "النتيجة"];
    const rows = [header];

    results.forEach(r => {
      rows.push([
        r.rank,
        r.name,
        ...r.subTotals.map(st => st.total),
        r.sum,
        r.avg,
        r.statusLabel
      ]);
    });

    // صف الإحصائيات
    rows.push([]);
    rows.push(["الإحصائيات"]);
    const passCount = results.filter(r => r.failedSubs === 0).length;
    const ikmCount  = results.filter(r => r.failedSubs > 0 && r.failedSubs <= 2).length;
    const failCount = results.filter(r => r.failedSubs > 2).length;
    rows.push(["إجمالي الطلاب", results.length]);
    rows.push(["ناجح", passCount]);
    rows.push(["إكمال", ikmCount]);
    rows.push(["راسب", failCount]);
    rows.push(["نسبة النجاح", `${results.length ? Math.round(passCount/results.length*100) : 0}%`]);

    _exportExcel(rows, `نتائج_${cls?.name||""}_${sec?.name||""}`);
  }

  async function printSectionResultsPDF() {
    const { results, subjects, cls, sec, yr } = _resCache;
    if (!results.length) { showToast("لا توجد بيانات للطباعة", "error"); return; }
    if (!window.html2canvas) { showToast("مكتبة html2canvas لم تُحمَّل بعد", "warning"); return; }
    if (!window.jspdf) { showToast("مكتبة jsPDF لم تُحمَّل بعد", "warning"); return; }

    const set        = settings();
    const passCount  = results.filter(r => r.failedSubs === 0).length;
    const passRate   = results.length ? Math.round(passCount/results.length*100) : 0;

    const subHeadersHTML = subjects.map(([,s]) =>
      `<th style="background:#1d4ed8;color:#fff;padding:7px 5px;text-align:center;font-size:11px">${esc(s.name)}</th>`
    ).join("");

    const rowsHTML = results.map(r => {
      const subCells = r.subTotals.map(st =>
        `<td style="text-align:center;padding:5px;font-weight:700;color:${st.pass?"#059669":"#dc2626"}">${st.total}</td>`
      ).join("");
      const colors = { green:"#d1fae5", orange:"#fff7ed", red:"#fee2e2" };
      const textColors = { green:"#059669", orange:"#d97706", red:"#dc2626" };
      return `<tr style="border-bottom:1px solid #e2e8f0">
        <td style="text-align:center;font-weight:700;color:#1d4ed8;padding:5px">${r.rank}</td>
        <td style="font-weight:700;padding:5px 8px;font-size:12px">${esc(r.name)}</td>
        ${subCells}
        <td style="text-align:center;font-weight:700;padding:5px">${r.sum}</td>
        <td style="text-align:center;font-weight:800;padding:5px;color:${r.avg>=PASS_PERCENT?"#059669":"#dc2626"}">${r.avg}%</td>
        <td style="text-align:center;padding:5px">
          <span style="background:${colors[r.statusClass]||colors.red};color:${textColors[r.statusClass]||textColors.red};padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">${r.statusLabel}</span>
        </td>
      </tr>`;
    }).join("");

    const html = `
    <div style="width:1050px;padding:30px 40px;background:#fff;font-family:'Cairo','Segoe UI',sans-serif;direction:rtl;color:#1e293b;box-sizing:border-box">
      <!-- ترويسة -->
      <div style="text-align:center;border-bottom:3px solid #1d4ed8;padding-bottom:16px;margin-bottom:20px">
        <div style="font-size:28px;margin-bottom:4px">${set.logo||"🏫"}</div>
        <div style="font-size:20px;font-weight:800;color:#1d4ed8">${esc(set.schoolName)}</div>
        <div style="font-size:13px;color:#64748b">وزارة التربية - جمهورية العراق</div>
        <div style="font-size:16px;font-weight:700;margin-top:8px">كشف نتائج الشعبة</div>
        <div style="font-size:13px;color:#64748b">${esc(cls?.name||"")} — ${esc(sec?.name||"")} | السنة الدراسية ${yr}</div>
      </div>

      <!-- إحصائيات مختصرة -->
      <div style="display:flex;gap:16px;margin-bottom:20px;justify-content:center">
        ${[
          ["#dbeafe","#1d4ed8","إجمالي الطلاب",results.length],
          ["#d1fae5","#059669","ناجح",results.filter(r=>r.failedSubs===0).length],
          ["#fff7ed","#d97706","إكمال",results.filter(r=>r.failedSubs>0&&r.failedSubs<=2).length],
          ["#fee2e2","#dc2626","راسب",results.filter(r=>r.failedSubs>2).length],
          ["#ede9fe","#7c3aed","نسبة النجاح",passRate+"%"],
        ].map(([bg,color,label,val])=>`
          <div style="background:${bg};border-radius:8px;padding:10px 16px;text-align:center;min-width:90px">
            <div style="font-size:20px;font-weight:800;color:${color}">${val}</div>
            <div style="font-size:11px;color:#64748b">${label}</div>
          </div>`).join("")}
      </div>

      <!-- جدول النتائج - بدون thead/tbody لتجنب مشكلة RTL في html2canvas -->
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <tbody>
          <tr>
            <td style="background:#1d4ed8;color:#fff;padding:8px;text-align:center;font-weight:700">الترتيب</td>
            <td style="background:#1d4ed8;color:#fff;padding:8px;text-align:right;font-weight:700">اسم الطالب</td>
            ${subHeadersHTML.replace(/<th /g,"<td ").replace(/<\/th>/g,"</td>")}
            <td style="background:#1d4ed8;color:#fff;padding:8px;text-align:center;font-weight:700">المجموع</td>
            <td style="background:#1d4ed8;color:#fff;padding:8px;text-align:center;font-weight:700">المعدل</td>
            <td style="background:#1d4ed8;color:#fff;padding:8px;text-align:center;font-weight:700">النتيجة</td>
          </tr>
          ${rowsHTML}
        </tbody>
      </table>

      <!-- توقيع -->
      <div style="display:flex;justify-content:space-between;margin-top:30px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b">
        <div style="text-align:center"><div style="margin-bottom:25px">توقيع مدير المدرسة</div><div>__________________</div></div>
        <div style="text-align:center;color:#94a3b8;font-size:11px"><div>تاريخ الإصدار</div><div>${new Date().toLocaleDateString("ar-IQ")}</div></div>
        <div style="text-align:center"><div style="margin-bottom:25px">الختم الرسمي</div><div>__________________</div></div>
      </div>
    </div>`;

    const container = document.createElement("div");
    container.style.cssText = [
      "position:fixed","top:0","left:0","z-index:99999",
      "opacity:0","pointer-events:none","overflow:visible"
    ].join(";");
    container.innerHTML = html;
    document.body.appendChild(container);

    try {
      showToast("جاري توليد PDF...", "info");
      await new Promise(r => setTimeout(r, 200));

      const el     = container.firstElementChild;
      const canvas = await html2canvas(el, {
        scale: 1.8, useCORS: true, logging: false, backgroundColor: "#ffffff",
        scrollX: 0, scrollY: 0
      });

      const { jsPDF } = window.jspdf;
      const doc  = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pdfW = doc.internal.pageSize.getWidth();
      const pdfH = doc.internal.pageSize.getHeight();

      const pageHeightPx = Math.floor(canvas.width * pdfH / pdfW);
      const totalPages   = Math.ceil(canvas.height / pageHeightPx);

      for (let i = 0; i < totalPages; i++) {
        if (i > 0) doc.addPage();
        const srcY      = i * pageHeightPx;
        const srcH      = Math.min(pageHeightPx, canvas.height - srcY);
        const pageCanvas = document.createElement("canvas");
        pageCanvas.width  = canvas.width;
        pageCanvas.height = srcH;
        pageCanvas.getContext("2d").drawImage(
          canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH
        );
        const sliceH = srcH * pdfW / canvas.width;
        doc.addImage(pageCanvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, pdfW, sliceH);
      }

      doc.save(`نتائج_${cls?.name||""}_${sec?.name||""}_${yr}.pdf`);
      showToast("تم تصدير PDF بنجاح", "success");
    } catch(e) {
      showToast("خطأ في توليد PDF: " + e.message, "error");
      console.error(e);
    } finally {
      document.body.removeChild(container);
    }
  }

  /* ====================================================
     HELPERS
     ==================================================== */
  function _exportExcel(rows, filename) {
    try {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!dir"] = "rtl";
      ws["!cols"] = rows[0].map((_, i) => ({
        wch: Math.max(...rows.map(r => (r[i]?.toString()||"").length), 10)
      }));
      XLSX.utils.book_append_sheet(wb, ws, "البيانات");
      XLSX.writeFile(wb, `${filename}_${year()}.xlsx`);
      showToast("تم تصدير الملف", "success");
    } catch(e) {
      showToast("خطأ في التصدير: " + e.message, "error");
    }
  }

  return {
    exportStudentsExcel, exportGradesExcel, exportTeacherGrades,
    exportStudentGradesExcel, showAttendanceReport, exportAttendanceExcel,
    showCertificateOptions, exportSectionCertificates, printStudentCertificate,
    showStudentReport, showGradeReportOptions,
    showImportModal, downloadTemplate, previewImport, confirmImport,
    showAcademicHistory, _showYearGrades,
    renderAdvancedStats, initAdvancedCharts,
    renderSectionResults, loadSectionResults, _loadResSections,
    exportSectionResultsExcel, printSectionResultsPDF,
    _loadRepSections, _loadCertSections, _loadExpSections, _expGradesGo,
    _loadImpSections
  };
})();
