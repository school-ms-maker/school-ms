// ─── Attendance Module ────────────────────────────────────
const Attendance = {
  classes: [],
  activeTab: 'mark',

  async load() {
    const today = new Date().toISOString().split('T')[0];
    const page = document.getElementById('page-attendance');
    page.innerHTML = `
      <div class="tab-bar">
        <button class="tab-btn active" data-tab="mark" onclick="Attendance.switchTab('mark',this)">📋 Mark Attendance</button>
        <button class="tab-btn" data-tab="history" onclick="Attendance.switchTab('history',this)">📜 Attendance History</button>
      </div>

      <!-- MARK TAB -->
      <div id="att-tab-mark">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="form-group" style="margin:0;min-width:160px;">
              <label>Date</label>
              <input type="date" id="att-date" value="${today}" onchange="Attendance.loadStudents()" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;">
            </div>
            <div class="form-group" style="margin:0;min-width:180px;">
              <label>Class</label>
              <select id="att-class" onchange="Attendance.loadStudents()" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;background:white;">
                <option value="all">All Classes</option>
              </select>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <button class="btn btn-outline btn-sm" onclick="Attendance.markAll('Present')">✅ Mark All Present</button>
              <button class="btn btn-outline btn-sm" onclick="Attendance.markAll('Absent')">❌ Mark All Absent</button>
            </div>
            <button class="btn btn-primary" style="margin-left:auto;" onclick="Attendance.saveAttendance()">
              <span id="att-save-text">💾 Save Attendance</span>
              <span id="att-save-spinner" class="spinner hidden"></span>
            </button>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>Student List</h3>
            <span id="att-summary" style="font-size:0.82rem;color:var(--gray-400);"></span>
          </div>
          <div id="att-student-list"><div class="page-loader"><div class="loader-ring"></div></div></div>
        </div>
      </div>

      <!-- HISTORY TAB -->
      <div id="att-tab-history" class="hidden">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="form-group" style="margin:0;">
              <label>From</label>
              <input type="date" id="hist-from" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;">
            </div>
            <div class="form-group" style="margin:0;">
              <label>To</label>
              <input type="date" id="hist-to" value="${today}" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;">
            </div>
            <div class="form-group" style="margin:0;min-width:160px;">
              <label>Class</label>
              <select id="hist-class" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;background:white;">
                <option value="all">All Classes</option>
              </select>
            </div>
            <button class="btn btn-primary" onclick="Attendance.loadHistory()">🔍 Filter</button>
          </div>
        </div>
        <div class="card">
          <div id="att-history-area"><div class="empty-state"><div class="empty-icon">📅</div><p>Select filters and click Filter to view history.</p></div></div>
        </div>
      </div>
    `;

    await this.loadClasses();
    await this.loadStudents();
  },

  async loadClasses() {
    const res = await api.get('/attendance/classes');
    if (!res || !res.ok) return;
    this.classes = res.data.data;
    ['att-class', 'hist-class'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      this.classes.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        sel.appendChild(opt);
      });
    });
  },

  switchTab(tab, btn) {
    this.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('att-tab-mark').classList.toggle('hidden', tab !== 'mark');
    document.getElementById('att-tab-history').classList.toggle('hidden', tab !== 'history');
  },

  async loadStudents() {
    const date = document.getElementById('att-date')?.value;
    const cls  = document.getElementById('att-class')?.value || 'all';
    if (!date) return;

    const area = document.getElementById('att-student-list');
    if (!area) return;
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    let url = '/attendance?date=' + date;
    if (cls && cls !== 'all') url += '&class=' + encodeURIComponent(cls);

    const res = await api.get(url);
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load students.</div>'; return; }

    const students = res.data.data;
    const summaryEl = document.getElementById('att-summary');

    if (!students.length) {
      if (summaryEl) summaryEl.textContent = '';
      area.innerHTML = '<div class="empty-state"><div class="empty-icon">🎓</div><p>No students found for this class.</p></div>';
      return;
    }

    const present = students.filter(s => s.status === 'Present').length;
    const absent  = students.filter(s => s.status === 'Absent').length;
    if (summaryEl) summaryEl.textContent = `${students.length} students · ✅ ${present} present · ❌ ${absent} absent`;

    area.innerHTML = `
      <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Student Name</th><th>Class</th><th style="text-align:center;">Present</th><th style="text-align:center;">Absent</th></tr></thead>
        <tbody>
          ${students.map((s, i) => `
            <tr id="att-row-${s.id}">
              <td style="color:var(--gray-400);font-size:0.8rem;">${i+1}</td>
              <td><strong>${escA(s.name)}</strong></td>
              <td><span class="badge badge-navy">${escA(s.class)}</span></td>
              <td style="text-align:center;">
                <label class="att-radio">
                  <input type="radio" name="att-${s.id}" value="Present" ${s.status === 'Present' ? 'checked' : ''} onchange="Attendance.updateSummary()">
                  <span class="att-dot present">✅</span>
                </label>
              </td>
              <td style="text-align:center;">
                <label class="att-radio">
                  <input type="radio" name="att-${s.id}" value="Absent" ${s.status === 'Absent' ? 'checked' : ''} onchange="Attendance.updateSummary()">
                  <span class="att-dot absent">❌</span>
                </label>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
      </div>`;

    this._students = students;
  },

  markAll(status) {
    if (!this._students) return;
    this._students.forEach(s => {
      const radio = document.querySelector(`input[name="att-${s.id}"][value="${status}"]`);
      if (radio) radio.checked = true;
    });
    this.updateSummary();
  },

  updateSummary() {
    if (!this._students) return;
    const present = this._students.filter(s => {
      const r = document.querySelector(`input[name="att-${s.id}"][value="Present"]`);
      return r && r.checked;
    }).length;
    const summaryEl = document.getElementById('att-summary');
    if (summaryEl) summaryEl.textContent = `${this._students.length} students · ✅ ${present} present · ❌ ${this._students.length - present} absent`;
  },

  async saveAttendance() {
    if (!this._students || !this._students.length) { showToast('No students to save', 'error'); return; }
    const date = document.getElementById('att-date')?.value;
    if (!date) { showToast('Please select a date', 'error'); return; }

    const records = this._students.map(s => {
      const r = document.querySelector(`input[name="att-${s.id}"]:checked`);
      return { student_id: s.id, status: r ? r.value : 'Absent' };
    });

    const btn = document.getElementById('att-save-text');
    const spinner = document.getElementById('att-save-spinner');
    btn.textContent = 'Saving…'; spinner.classList.remove('hidden');

    const res = await api.post('/attendance', { date, records });
    btn.textContent = '💾 Save Attendance'; spinner.classList.add('hidden');

    if (!res || !res.ok) { showToast(res?.data?.message || 'Failed to save', 'error'); return; }
    showToast(res.data.message, 'success');
  },

  async loadHistory() {
    const from   = document.getElementById('hist-from')?.value;
    const to     = document.getElementById('hist-to')?.value;
    const cls    = document.getElementById('hist-class')?.value || 'all';
    const area   = document.getElementById('att-history-area');
    if (!area) return;
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    let url = '/attendance/history?';
    if (from) url += 'from=' + from + '&';
    if (to)   url += 'to=' + to + '&';
    if (cls && cls !== 'all') url += 'class=' + encodeURIComponent(cls);

    const res = await api.get(url);
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load history.</div>'; return; }
    const rows = res.data.data;

    if (!rows.length) {
      area.innerHTML = '<div class="empty-state"><div class="empty-icon">📅</div><p>No attendance records found for the selected filters.</p></div>';
      return;
    }
    area.innerHTML = `
      <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Date</th><th>Student</th><th>Class</th><th>Status</th></tr></thead>
        <tbody>
          ${rows.map((r, i) => `
            <tr>
              <td style="color:var(--gray-400);font-size:0.8rem;">${i+1}</td>
              <td>${formatDate(r.date)}</td>
              <td><strong>${escA(r.student_name)}</strong></td>
              <td><span class="badge badge-navy">${escA(r.class)}</span></td>
              <td><span class="badge ${r.status==='Present'?'badge-green':'badge-red'}">${r.status}</span></td>
            </tr>`).join('')}
        </tbody>
      </table>
      </div>`;
  }
};

function escA(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

window.Attendance = Attendance;
