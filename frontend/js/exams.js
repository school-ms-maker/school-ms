// ─── Exams & Results Module ───────────────────────────────
const Exams = {
  TYPES: ['Midterm','Final','Monthly Test','Quiz','Annual'],
  CLASSES: ['Nursery','KG','Class 1','Class 2','Class 3','Class 4','Class 5','Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12'],
  SUBJECTS: ['Mathematics','English','Urdu','Science','Social Studies','Islamiyat','Computer','Physics','Chemistry','Biology','History','Geography','Pak Studies'],

  async load() {
    const page = document.getElementById('page-exams');
    page.innerHTML = `
      <div class="tab-bar">
        <button class="tab-btn active" data-etab="list"    onclick="Exams.switchTab('list',this)">📋 Exam List</button>
        <button class="tab-btn"        data-etab="marks"   onclick="Exams.switchTab('marks',this)">✏️ Enter Marks</button>
        <button class="tab-btn"        data-etab="results" onclick="Exams.switchTab('results',this)">📊 View Results</button>
        <button class="tab-btn"        data-etab="history" onclick="Exams.switchTab('history',this)">📜 Student History</button>
      </div>

      <!-- LIST TAB -->
      <div id="exam-tab-list">
        <div class="card">
          <div class="card-header">
            <h3>Examinations</h3>
            <button class="btn btn-amber" onclick="Exams.openAddModal()">➕ Create Exam</button>
          </div>
          <div class="filters-bar">
            <div class="search-bar"><span class="search-icon">🔍</span><input type="text" id="exam-search" placeholder="Search exams…" oninput="Exams.filterList(this.value)"></div>
            <div class="filter-group"><label>Type</label>
              <select class="filter-select" id="exam-type-filter" onchange="Exams.filterList()">
                <option value="">All Types</option>
                ${this.TYPES.map(t => `<option>${t}</option>`).join('')}
              </select>
            </div>
            <div class="filter-group"><label>Class</label>
              <select class="filter-select" id="exam-class-filter" onchange="Exams.filterList()">
                <option value="">All Classes</option>
                ${this.CLASSES.map(c => `<option>${c}</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="exam-list-area"><div class="page-loader"><div class="loader-ring"></div></div></div>
        </div>
      </div>

      <!-- MARKS ENTRY TAB -->
      <div id="exam-tab-marks" class="hidden">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="filter-group"><label>Select Exam</label>
              <select class="filter-select" id="marks-exam-sel" onchange="Exams.loadMarksForm()" style="min-width:220px;">
                <option value="">— Select Exam —</option>
              </select>
            </div>
            <div class="filter-group"><label>Subject</label>
              <select class="filter-select" id="marks-subject-sel" style="min-width:180px;">
                ${this.SUBJECTS.map(s => `<option>${s}</option>`).join('')}
              </select>
            </div>
            <div class="filter-group"><label>Total Marks</label>
              <input type="number" class="filter-input" id="marks-total" value="100" min="1" style="width:110px;">
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Mark Entry Sheet</h3>
            <button class="btn btn-primary" onclick="Exams.saveMarks()">
              <span id="marks-save-txt">💾 Save Marks</span>
              <span id="marks-save-spin" class="spinner dark hidden"></span>
            </button>
          </div>
          <div id="marks-entry-area">
            <div class="empty-state"><span class="empty-icon">📝</span><p>Select an exam above to begin entering marks.</p></div>
          </div>
        </div>
      </div>

      <!-- RESULTS TAB -->
      <div id="exam-tab-results" class="hidden">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="filter-group"><label>Select Exam</label>
              <select class="filter-select" id="results-exam-sel" onchange="Exams.loadResults()" style="min-width:240px;">
                <option value="">— Select Exam —</option>
              </select>
            </div>
          </div>
        </div>
        <div id="results-area">
          <div class="empty-state"><span class="empty-icon">📊</span><p>Select an exam to view results.</p></div>
        </div>
      </div>

      <!-- HISTORY TAB -->
      <div id="exam-tab-history" class="hidden">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="filter-group"><label>Select Student</label>
              <select class="filter-select" id="history-student-sel" style="min-width:240px;">
                <option value="">— Select Student —</option>
              </select>
            </div>
            <button class="btn btn-primary" onclick="Exams.loadHistory()">📜 Load History</button>
          </div>
        </div>
        <div id="history-area">
          <div class="empty-state"><span class="empty-icon">📜</span><p>Select a student to view their exam history.</p></div>
        </div>
      </div>

      <!-- Add/Edit Exam Modal -->
      <div id="exam-modal" class="modal-overlay hidden">
        <div class="modal">
          <div class="modal-header">
            <h3 id="exam-modal-title">Create Exam</h3>
            <button class="modal-close" onclick="Exams.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="exam-modal-alert" class="hidden"></div>
            <form id="exam-form">
              <input type="hidden" id="exam-edit-id">
              <div class="form-group"><label>Exam Title</label><input type="text" name="title" id="ef-title" placeholder="e.g. Mid-Year Examination 2025"></div>
              <div class="form-row">
                <div class="form-group"><label>Exam Type</label>
                  <select name="type" id="ef-type">
                    ${this.TYPES.map(t => `<option>${t}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"><label>Class</label>
                  <select name="class" id="ef-class">
                    <option value="">— Select —</option>
                    ${this.CLASSES.map(c => `<option>${c}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label>Total Marks</label><input type="number" name="total_marks" id="ef-total" value="100" min="1"></div>
                <div class="form-group"><label>Exam Date</label><input type="date" name="exam_date" id="ef-date"></div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="Exams.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="Exams.saveExam()">
              <span id="exam-save-txt">Save Exam</span>
              <span id="exam-save-spin" class="spinner hidden"></span>
            </button>
          </div>
        </div>
      </div>
    `;

    this._allExams = [];
    await this.fetchExams();
    await this.loadStudentList();
  },

  switchTab(tab, btn) {
    document.querySelectorAll('[data-etab]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['list','marks','results','history'].forEach(t =>
      document.getElementById('exam-tab-' + t)?.classList.toggle('hidden', t !== tab)
    );
  },

  async fetchExams() {
    const res = await api.get('/exams');
    if (!res || !res.ok) return;
    this._allExams = res.data.data;
    this.renderList(this._allExams);
    this._populateExamSelects();
  },

  _populateExamSelects() {
    ['marks-exam-sel','results-exam-sel'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = '<option value="">— Select Exam —</option>';
      this._allExams.forEach(e => {
        const o = document.createElement('option');
        o.value = e.id;
        o.textContent = `${e.title} — ${e.class} (${e.type})`;
        sel.appendChild(o);
      });
      if (cur) sel.value = cur;
    });
  },

  filterList(search = '') {
    const s = (search || document.getElementById('exam-search')?.value || '').toLowerCase();
    const type = document.getElementById('exam-type-filter')?.value || '';
    const cls  = document.getElementById('exam-class-filter')?.value || '';
    let filtered = this._allExams;
    if (s)    filtered = filtered.filter(e => e.title.toLowerCase().includes(s) || e.class.toLowerCase().includes(s));
    if (type) filtered = filtered.filter(e => e.type === type);
    if (cls)  filtered = filtered.filter(e => e.class === cls);
    this.renderList(filtered);
  },

  renderList(exams) {
    const area = document.getElementById('exam-list-area');
    if (!area) return;
    if (!exams.length) {
      area.innerHTML = '<div class="empty-state"><span class="empty-icon">📝</span><p>No exams found.<br>Click "Create Exam" to add one.</p></div>';
      return;
    }
    const typeBadge = { Midterm:'badge-blue', Final:'badge-navy', 'Monthly Test':'badge-amber', Quiz:'badge-purple', Annual:'badge-red' };
    area.innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>#</th><th>Title</th><th>Type</th><th>Class</th><th>Total Marks</th><th>Date</th><th>Actions</th></tr></thead>
        <tbody>
          ${exams.map((e, i) => `
            <tr>
              <td style="color:var(--gray-400);font-size:.78rem;">${i+1}</td>
              <td><strong>${esc(e.title)}</strong></td>
              <td><span class="badge ${typeBadge[e.type]||'badge-gray'}">${e.type}</span></td>
              <td><span class="badge badge-navy">${esc(e.class)}</span></td>
              <td>${e.total_marks}</td>
              <td style="color:var(--gray-500);font-size:.82rem;">${formatDate(e.exam_date)}</td>
              <td><div class="td-actions">
                <button class="btn btn-outline btn-sm" onclick="Exams.openEditModal(${e.id})">✏️</button>
                <button class="btn btn-danger btn-sm" onclick="Exams.deleteExam(${e.id},'${esc(e.title)}')">🗑️</button>
              </div></td>
            </tr>`).join('')}
        </tbody>
      </table></div>`;
  },

  openAddModal() {
    document.getElementById('exam-modal-title').textContent = 'Create New Exam';
    document.getElementById('exam-edit-id').value = '';
    document.getElementById('exam-form').reset();
    document.getElementById('ef-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('exam-modal-alert').className = 'hidden';
    clearFormErrors(document.getElementById('exam-form'));
    document.getElementById('exam-modal').classList.remove('hidden');
  },

  async openEditModal(id) {
    document.getElementById('exam-modal-title').textContent = 'Edit Exam';
    document.getElementById('exam-modal-alert').className = 'hidden';
    clearFormErrors(document.getElementById('exam-form'));
    document.getElementById('exam-modal').classList.remove('hidden');
    const res = await api.get('/exams/' + id);
    if (!res || !res.ok) { showToast('Failed to load exam', 'error'); this.closeModal(); return; }
    const e = res.data.data;
    document.getElementById('exam-edit-id').value = e.id;
    document.getElementById('ef-title').value = e.title;
    document.getElementById('ef-type').value  = e.type;
    document.getElementById('ef-class').value = e.class;
    document.getElementById('ef-total').value = e.total_marks;
    document.getElementById('ef-date').value  = e.exam_date?.split('T')[0] || '';
  },

  closeModal() { document.getElementById('exam-modal').classList.add('hidden'); },

  async saveExam() {
    const form = document.getElementById('exam-form');
    clearFormErrors(form);
    let valid = true;
    const title = document.getElementById('ef-title');
    const cls   = document.getElementById('ef-class');
    const total = document.getElementById('ef-total');
    const date  = document.getElementById('ef-date');
    if (!title.value.trim()) { showFieldError(title, 'Title is required'); valid = false; }
    if (!cls.value)          { showFieldError(cls, 'Class is required'); valid = false; }
    if (!total.value || total.value < 1) { showFieldError(total, 'Enter valid marks'); valid = false; }
    if (!date.value)         { showFieldError(date, 'Date is required'); valid = false; }
    if (!valid) return;

    const id = document.getElementById('exam-edit-id').value;
    const payload = {
      title: title.value.trim(), type: document.getElementById('ef-type').value,
      class: cls.value, total_marks: Number(total.value), exam_date: date.value
    };
    const txt = document.getElementById('exam-save-txt');
    const sp  = document.getElementById('exam-save-spin');
    txt.textContent = 'Saving…'; sp.classList.remove('hidden');

    const res = id ? await api.put('/exams/'+id, payload) : await api.post('/exams', payload);
    txt.textContent = 'Save Exam'; sp.classList.add('hidden');

    if (!res || !res.ok) {
      const al = document.getElementById('exam-modal-alert');
      al.className = 'alert alert-error'; al.textContent = res?.data?.message || 'Save failed'; return;
    }
    this.closeModal();
    showToast(id ? 'Exam updated!' : 'Exam created!', 'success');
    await this.fetchExams();
  },

  async deleteExam(id, title) {
    showConfirm('Delete exam', title, async () => {
      const res = await api.delete('/exams/'+id);
      if (!res || !res.ok) { showToast('Failed to delete exam', 'error'); return; }
      showToast('Exam deleted', 'success');
      await this.fetchExams();
    });
  },

  async loadStudentList() {
    const res = await api.get('/fees/students-list');
    if (!res || !res.ok) return;
    this._students = res.data.data;
    const sel = document.getElementById('history-student-sel');
    if (sel) {
      this._students.forEach(s => {
        const o = document.createElement('option');
        o.value = s.id; o.textContent = `${s.name} — ${s.class}`;
        sel.appendChild(o);
      });
    }
  },

  async loadMarksForm() {
    const examId = document.getElementById('marks-exam-sel')?.value;
    const area = document.getElementById('marks-entry-area');
    if (!examId || !area) { if(area) area.innerHTML = '<div class="empty-state"><span class="empty-icon">📝</span><p>Select an exam to begin.</p></div>'; return; }
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const exam = this._allExams.find(e => e.id == examId);
    if (!exam) return;

    // Get students in this class
    const studentsRes = await api.get('/students?search=');
    if (!studentsRes || !studentsRes.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load students.</div>'; return; }
    const students = studentsRes.data.data.filter(s => s.class === exam.class);

    if (!students.length) {
      area.innerHTML = `<div class="empty-state"><span class="empty-icon">🎓</span><p>No students found in ${esc(exam.class)}.<br>Add students to this class first.</p></div>`;
      return;
    }

    // Load existing results for this exam+subject
    const subject = document.getElementById('marks-subject-sel')?.value;
    const totalMarks = document.getElementById('marks-total')?.value || 100;
    const existingRes = await api.get('/exams/'+examId+'/results');
    const existing = existingRes?.ok ? existingRes.data.data : [];

    area.innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>#</th><th>Student Name</th><th>Class</th><th>Marks Obtained <small style="font-weight:400;opacity:.6;">/ ${totalMarks}</small></th><th>Grade</th></tr></thead>
        <tbody>
          ${students.map((s, i) => {
            const prev = existing.find(r => r.student_id === s.id && r.subject === subject);
            return `<tr>
              <td style="color:var(--gray-400);font-size:.78rem;">${i+1}</td>
              <td><strong>${esc(s.name)}</strong></td>
              <td><span class="badge badge-navy">${esc(s.class)}</span></td>
              <td>
                <input type="number" class="filter-input marks-input" data-student-id="${s.id}"
                  value="${prev ? prev.marks_obtained : ''}" min="0" max="${totalMarks}"
                  placeholder="0–${totalMarks}" style="width:120px;" oninput="Exams.previewGrade(this,${totalMarks})">
              </td>
              <td id="grade-preview-${s.id}">${prev ? gradeBadge(prev.grade) : '<span style="color:var(--gray-300);">—</span>'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table></div>`;
  },

  previewGrade(input, total) {
    const sid = input.dataset.studentId;
    const el = document.getElementById('grade-preview-' + sid);
    if (!el) return;
    const val = parseFloat(input.value);
    if (isNaN(val) || input.value === '') { el.innerHTML = '<span style="color:var(--gray-300);">—</span>'; return; }
    const pct = (Math.min(val, total) / total) * 100;
    const g = pct >= 80 ? 'A' : pct >= 60 ? 'B' : pct >= 40 ? 'C' : 'F';
    el.innerHTML = gradeBadge(g);
  },

  async saveMarks() {
    const examId  = document.getElementById('marks-exam-sel')?.value;
    const subject = document.getElementById('marks-subject-sel')?.value;
    const total   = Number(document.getElementById('marks-total')?.value) || 100;
    if (!examId) { showToast('Please select an exam', 'error'); return; }

    const inputs = document.querySelectorAll('.marks-input');
    if (!inputs.length) { showToast('No marks to save', 'error'); return; }

    const records = [];
    let hasError = false;
    inputs.forEach(inp => {
      const val = inp.value.trim();
      if (val === '') return; // skip blank
      const m = parseFloat(val);
      if (isNaN(m) || m < 0 || m > total) { inp.style.borderColor = 'var(--red)'; hasError = true; return; }
      inp.style.borderColor = '';
      records.push({ student_id: Number(inp.dataset.studentId), subject, marks_obtained: m, total_marks: total });
    });
    if (hasError) { showToast('Fix invalid marks highlighted in red', 'error'); return; }
    if (!records.length) { showToast('Enter at least one mark', 'error'); return; }

    const txt = document.getElementById('marks-save-txt');
    const sp  = document.getElementById('marks-save-spin');
    txt.textContent = 'Saving…'; sp.classList.remove('hidden');
    const res = await api.post('/exams/'+examId+'/results', { results: records });
    txt.textContent = '💾 Save Marks'; sp.classList.add('hidden');

    if (!res || !res.ok) { showToast(res?.data?.message || 'Failed to save', 'error'); return; }
    showToast(res.data.message, 'success');
    await this.loadMarksForm(); // refresh to show updated grades
  },

  async loadResults() {
    const examId = document.getElementById('results-exam-sel')?.value;
    const area   = document.getElementById('results-area');
    if (!examId || !area) return;
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const res = await api.get('/exams/'+examId+'/results');
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load results.</div>'; return; }

    const { exam, data: rows } = res.data;
    if (!rows.length) {
      area.innerHTML = '<div class="empty-state"><span class="empty-icon">📊</span><p>No results entered yet for this exam.<br>Use the "Enter Marks" tab to add marks.</p></div>';
      return;
    }

    // Group by student
    const byStudent = {};
    rows.forEach(r => {
      if (!byStudent[r.student_id]) byStudent[r.student_id] = { name: r.student_name, father: r.father_name, class: r.class, subjects: [] };
      byStudent[r.student_id].subjects.push(r);
    });

    const students = Object.values(byStudent).map(s => {
      const totalObt = s.subjects.reduce((a,r) => a + r.marks_obtained, 0);
      const totalMax = s.subjects.reduce((a,r) => a + r.total_marks, 0);
      const pct = totalMax ? parseFloat(((totalObt/totalMax)*100).toFixed(1)) : 0;
      const grade = pct >= 80 ? 'A' : pct >= 60 ? 'B' : pct >= 40 ? 'C' : 'F';
      return { ...s, totalObt, totalMax, pct, grade };
    }).sort((a,b) => b.pct - a.pct);

    area.innerHTML = `
      <div class="result-card">
        <div class="result-card-header">
          <h3>${esc(exam.title)}</h3>
          <p>${esc(exam.class)} · ${exam.type} · ${formatDate(exam.exam_date)}</p>
        </div>
        <div style="padding:1rem 1.4rem;border-bottom:1px solid var(--gray-100);display:flex;gap:.5rem;flex-wrap:wrap;" class="no-print">
          <button class="btn btn-outline btn-sm" onclick="window.print()">🖨️ Print Results</button>
        </div>
        <div class="table-wrap">
        <table>
          <thead><tr><th>Rank</th><th>Student</th><th>Class</th>
            ${[...new Set(rows.map(r => r.subject))].map(s => `<th>${esc(s)}</th>`).join('')}
            <th>Total</th><th>%</th><th>Grade</th>
          </tr></thead>
          <tbody>
            ${students.map((s, i) => {
              const subjectCols = [...new Set(rows.map(r => r.subject))].map(sub => {
                const r = s.subjects.find(r => r.subject === sub);
                return `<td>${r ? `<span style="font-weight:600;">${r.marks_obtained}</span><span style="font-size:.72rem;color:var(--gray-400);">/${r.total_marks}</span>` : '—'}</td>`;
              }).join('');
              return `<tr>
                <td style="font-weight:700;color:var(--amber-dark);">#${i+1}</td>
                <td><strong>${esc(s.name)}</strong><br><span style="font-size:.74rem;color:var(--gray-400);">${esc(s.father)}</span></td>
                <td><span class="badge badge-navy">${esc(s.class)}</span></td>
                ${subjectCols}
                <td><strong>${s.totalObt}/${s.totalMax}</strong></td>
                <td><strong>${s.pct}%</strong></td>
                <td>${gradeBadge(s.grade)}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
        </div>
        <div class="result-summary-bar">
          <div class="result-summary-item"><div class="result-summary-label">Students</div><div class="result-summary-value">${students.length}</div></div>
          <div class="result-summary-item"><div class="result-summary-label">Class Avg</div><div class="result-summary-value">${(students.reduce((a,s)=>a+s.pct,0)/students.length).toFixed(1)}%</div></div>
          <div class="result-summary-item"><div class="result-summary-label">Highest</div><div class="result-summary-value">${Math.max(...students.map(s=>s.pct))}%</div></div>
          <div class="result-summary-item"><div class="result-summary-label">Pass Rate</div><div class="result-summary-value">${Math.round((students.filter(s=>s.grade!=='F').length/students.length)*100)}%</div></div>
        </div>
      </div>`;
  },

  async loadHistory() {
    const sid = document.getElementById('history-student-sel')?.value;
    const area = document.getElementById('history-area');
    if (!sid || !area) { showToast('Please select a student', 'error'); return; }
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const res = await api.get('/exams/student/'+sid+'/history');
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load.</div>'; return; }
    const rows = res.data.data;
    const student = this._students?.find(s => s.id == sid);

    if (!rows.length) {
      area.innerHTML = '<div class="empty-state"><span class="empty-icon">📜</span><p>No exam history for this student yet.</p></div>';
      return;
    }

    area.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Result History — ${student ? esc(student.name) : 'Student'}</h3><button class="btn btn-outline btn-sm no-print" onclick="window.print()">🖨️ Print</button></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Exam</th><th>Type</th><th>Subject</th><th>Marks</th><th>%</th><th>Grade</th><th>Date</th></tr></thead>
          <tbody>
            ${rows.map(r => `<tr>
              <td><strong>${esc(r.exam_title)}</strong></td>
              <td><span class="badge badge-blue">${r.exam_type}</span></td>
              <td>${esc(r.subject)}</td>
              <td>${r.marks_obtained}/${r.total_marks}</td>
              <td>${r.percentage}%</td>
              <td>${gradeBadge(r.grade)}</td>
              <td style="font-size:.8rem;color:var(--gray-400);">${formatDate(r.exam_date)}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>`;
  }
};
window.Exams = Exams;
