// ─── Fees Module ──────────────────────────────────────────
const Fees = {
  MONTHS: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  activeTab: 'list',

  async load() {
    const page = document.getElementById('page-fees');
    const curYear  = new Date().getFullYear();
    const curMonth = this.MONTHS[new Date().getMonth()];

    page.innerHTML = `
      <div class="tab-bar">
        <button class="tab-btn active" data-tab="list"     onclick="Fees.switchTab('list',this)">💳 Fee Records</button>
        <button class="tab-btn"        data-tab="generate" onclick="Fees.switchTab('generate',this)">➕ Generate Fees</button>
        <button class="tab-btn"        data-tab="receipt"  onclick="Fees.switchTab('receipt',this)">🧾 Student Receipt</button>
      </div>

      <!-- FEE LIST TAB -->
      <div id="fee-tab-list">
        <div class="card" style="margin-bottom:1rem;">
          <div class="card-body" style="display:flex;gap:0.75rem;flex-wrap:wrap;align-items:flex-end;">
            <div class="form-group" style="margin:0;min-width:140px;">
              <label>Month</label>
              <select id="fee-filter-month" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;background:white;">
                <option value="">All Months</option>
                ${this.MONTHS.map(m => `<option value="${m}" ${m===curMonth?'selected':''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;min-width:110px;">
              <label>Year</label>
              <input type="number" id="fee-filter-year" value="${curYear}" min="2020" max="2099" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;width:110px;">
            </div>
            <div class="form-group" style="margin:0;">
              <label>Status</label>
              <select id="fee-filter-status" style="padding:0.6rem 0.9rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.9rem;outline:none;background:white;">
                <option value="">All</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div class="search-bar" style="min-width:200px;">
              <span class="search-icon">🔍</span>
              <input type="text" id="fee-search" placeholder="Search student…">
            </div>
            <button class="btn btn-primary" onclick="Fees.loadFees()">🔍 Filter</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3>Fee Records</h3>
            <span id="fee-list-summary" style="font-size:0.82rem;color:var(--gray-400);"></span>
          </div>
          <div id="fee-list-area"><div class="page-loader"><div class="loader-ring"></div></div></div>
        </div>
      </div>

      <!-- GENERATE FEES TAB -->
      <div id="fee-tab-generate" class="hidden">
        <div class="card" style="max-width:520px;">
          <div class="card-header"><h3>Generate Monthly Fees</h3></div>
          <div class="card-body">
            <div id="gen-alert" class="hidden" style="margin-bottom:1rem;"></div>
            <div class="form-group">
              <label>Month</label>
              <select id="gen-month" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;">
                ${this.MONTHS.map(m => `<option value="${m}" ${m===curMonth?'selected':''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Year</label>
              <input type="number" id="gen-year" value="${curYear}" min="2020" max="2099" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;">
            </div>
            <div class="form-group">
              <label>Fee Amount (Rs)</label>
              <input type="number" id="gen-amount" placeholder="e.g. 2500" min="1" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;">
            </div>
            <div class="form-group">
              <label>Assign To</label>
              <select id="gen-target" onchange="Fees.toggleStudentPicker()" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;background:white;">
                <option value="all">All Students</option>
                <option value="class">Specific Class</option>
                <option value="student">Specific Students</option>
              </select>
            </div>
            <div id="gen-class-picker" class="form-group hidden">
              <label>Select Class</label>
              <select id="gen-class" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;background:white;">
                <option value="">Loading…</option>
              </select>
            </div>
            <div id="gen-student-picker" class="hidden">
              <label style="font-size:0.82rem;font-weight:600;color:var(--gray-600);letter-spacing:0.05em;text-transform:uppercase;margin-bottom:0.45rem;display:block;">Select Students</label>
              <div id="gen-student-list" style="max-height:200px;overflow-y:auto;border:1.5px solid var(--gray-200);border-radius:8px;padding:0.5rem;">
                <div style="color:var(--gray-400);font-size:0.85rem;padding:0.5rem;">Loading students…</div>
              </div>
            </div>
          </div>
          <div class="modal-footer" style="border-radius:0 0 var(--radius) var(--radius);">
            <button class="btn btn-amber" id="gen-btn" onclick="Fees.generateFees()">
              <span id="gen-btn-text">Generate Fees</span>
              <span id="gen-spinner" class="spinner hidden"></span>
            </button>
          </div>
        </div>
      </div>

      <!-- RECEIPT TAB -->
      <div id="fee-tab-receipt" class="hidden">
        <div class="card" style="max-width:600px;">
          <div class="card-header"><h3>Student Fee Receipt</h3></div>
          <div class="card-body">
            <div class="form-group">
              <label>Select Student</label>
              <select id="receipt-student" style="width:100%;padding:0.75rem 1rem;border:1.5px solid var(--gray-200);border-radius:8px;font-family:inherit;font-size:0.95rem;outline:none;background:white;">
                <option value="">— Select a Student —</option>
              </select>
            </div>
            <button class="btn btn-primary" onclick="Fees.loadReceipt()">📄 View Fees</button>
          </div>
          <div id="receipt-area"></div>
        </div>
      </div>
    `;

    await this.loadFees();
    await this.preloadStudents();
  },

  switchTab(tab, btn) {
    this.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ['list','generate','receipt'].forEach(t =>
      document.getElementById('fee-tab-' + t)?.classList.toggle('hidden', t !== tab)
    );
  },

  async preloadStudents() {
    const res = await api.get('/fees/students-list');
    if (!res || !res.ok) return;
    this._students = res.data.data;

    // Receipt dropdown
    const sel = document.getElementById('receipt-student');
    if (sel) {
      this._students.forEach(s => {
        const o = document.createElement('option');
        o.value = s.id; o.textContent = `${s.name} — ${s.class}`;
        sel.appendChild(o);
      });
    }

    // Student picker for generate
    const listEl = document.getElementById('gen-student-list');
    if (listEl) {
      if (!this._students.length) { listEl.innerHTML = '<div style="color:var(--gray-400);font-size:0.85rem;padding:0.5rem;">No students found</div>'; return; }
      listEl.innerHTML = this._students.map(s =>
        `<label style="display:flex;align-items:center;gap:0.5rem;padding:0.3rem 0.4rem;cursor:pointer;border-radius:4px;" onmouseover="this.style.background='var(--gray-100)'" onmouseout="this.style.background=''">
          <input type="checkbox" class="gen-student-cb" value="${s.id}">
          <span>${escF(s.name)}</span><span style="font-size:0.75rem;color:var(--gray-400);margin-left:auto;">${escF(s.class)}</span>
        </label>`
      ).join('');
    }

    // Class picker
    const classes = [...new Set(this._students.map(s => s.class))].sort();
    const classSel = document.getElementById('gen-class');
    if (classSel) {
      classSel.innerHTML = '<option value="">— Select Class —</option>';
      classes.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; classSel.appendChild(o); });
    }
  },

  toggleStudentPicker() {
    const target = document.getElementById('gen-target')?.value;
    document.getElementById('gen-class-picker')?.classList.toggle('hidden', target !== 'class');
    document.getElementById('gen-student-picker')?.classList.toggle('hidden', target !== 'student');
  },

  async loadFees() {
    const area = document.getElementById('fee-list-area');
    if (!area) return;
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const month  = document.getElementById('fee-filter-month')?.value || '';
    const year   = document.getElementById('fee-filter-year')?.value  || '';
    const status = document.getElementById('fee-filter-status')?.value || '';
    const search = document.getElementById('fee-search')?.value || '';

    let url = '/fees?';
    if (month)  url += 'month='  + encodeURIComponent(month)  + '&';
    if (year)   url += 'year='   + encodeURIComponent(year)   + '&';
    if (status) url += 'status=' + encodeURIComponent(status) + '&';
    if (search) url += 'search=' + encodeURIComponent(search) + '&';

    const res = await api.get(url);
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load fees.</div>'; return; }

    const fees = res.data.data;
    const paid    = fees.filter(f => f.status === 'Paid').reduce((s,f) => s + Number(f.amount), 0);
    const unpaid  = fees.filter(f => f.status === 'Unpaid').reduce((s,f) => s + Number(f.amount), 0);
    const summaryEl = document.getElementById('fee-list-summary');
    if (summaryEl) summaryEl.textContent = `${fees.length} records · ✅ Rs ${paid.toLocaleString()} collected · ⏳ Rs ${unpaid.toLocaleString()} pending`;

    if (!fees.length) {
      area.innerHTML = '<div class="empty-state"><div class="empty-icon">💰</div><p>No fee records found.<br>Use "Generate Fees" tab to create records.</p></div>';
      return;
    }

    area.innerHTML = `
      <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Student</th><th>Class</th><th>Month / Year</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${fees.map((f, i) => `
            <tr id="fee-row-${f.id}">
              <td style="color:var(--gray-400);font-size:0.8rem;">${i+1}</td>
              <td><strong>${escF(f.student_name)}</strong><br><span style="font-size:0.75rem;color:var(--gray-400);">${escF(f.father_name)}</span></td>
              <td><span class="badge badge-navy">${escF(f.class)}</span></td>
              <td>${escF(f.month)} ${f.year}</td>
              <td><strong>Rs ${Number(f.amount).toLocaleString()}</strong></td>
              <td><span class="badge ${f.status==='Paid'?'badge-green':'badge-red'}">${f.status}</span></td>
              <td>
                <div class="td-actions">
                  ${f.status === 'Unpaid'
                    ? `<button class="btn btn-success btn-sm" onclick="Fees.markPaid(${f.id})">✅ Mark Paid</button>`
                    : `<button class="btn btn-outline btn-sm" onclick="Fees.markUnpaid(${f.id})">↩️ Revert</button>`}
                  <button class="btn btn-danger btn-sm" onclick="Fees.deleteFee(${f.id})">🗑️</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
      </div>`;
  },

  async markPaid(id) {
    const res = await api.put('/fees/' + id + '/pay', {});
    if (!res || !res.ok) { showToast(res?.data?.message || 'Failed to mark paid', 'error'); return; }
    showToast('Fee marked as paid!', 'success');
    await this.loadFees();
  },

  async markUnpaid(id) {
    const res = await api.put('/fees/' + id + '/unpay', {});
    if (!res || !res.ok) { showToast(res?.data?.message || 'Failed to revert', 'error'); return; }
    showToast('Fee reverted to unpaid', 'info');
    await this.loadFees();
  },

  async deleteFee(id) {
    showConfirm('Are you sure you want to delete', 'this fee record?', async () => {
      const res = await api.delete('/fees/' + id);
      if (!res || !res.ok) { showToast('Failed to delete fee', 'error'); return; }
      showToast('Fee record deleted', 'success');
      await this.loadFees();
    });
  },

  async generateFees() {
    const month  = document.getElementById('gen-month')?.value;
    const year   = document.getElementById('gen-year')?.value;
    const amount = document.getElementById('gen-amount')?.value;
    const target = document.getElementById('gen-target')?.value;
    const alertEl = document.getElementById('gen-alert');

    alertEl.className = 'hidden';

    if (!month || !year || !amount || Number(amount) <= 0) {
      alertEl.className = 'alert alert-error'; alertEl.textContent = 'Please fill all fields with valid values.'; return;
    }

    let student_ids = [];
    if (target === 'all') {
      student_ids = (this._students || []).map(s => s.id);
    } else if (target === 'class') {
      const cls = document.getElementById('gen-class')?.value;
      if (!cls) { alertEl.className = 'alert alert-error'; alertEl.textContent = 'Please select a class.'; return; }
      student_ids = (this._students || []).filter(s => s.class === cls).map(s => s.id);
    } else {
      const checked = document.querySelectorAll('.gen-student-cb:checked');
      student_ids = [...checked].map(c => Number(c.value));
    }

    if (!student_ids.length) { alertEl.className = 'alert alert-error'; alertEl.textContent = 'No students selected.'; return; }

    const btn = document.getElementById('gen-btn');
    const txt = document.getElementById('gen-btn-text');
    const sp  = document.getElementById('gen-spinner');
    btn.disabled = true; txt.textContent = 'Generating…'; sp.classList.remove('hidden');

    const res = await api.post('/fees', { month, year: Number(year), amount: Number(amount), student_ids });
    btn.disabled = false; txt.textContent = 'Generate Fees'; sp.classList.add('hidden');

    if (!res || !res.ok) {
      alertEl.className = 'alert alert-error'; alertEl.textContent = res?.data?.message || 'Failed to generate fees'; return;
    }
    alertEl.className = 'alert alert-success'; alertEl.textContent = res.data.message;
    showToast(res.data.message, 'success');
  },

  async loadReceipt() {
    const sid = document.getElementById('receipt-student')?.value;
    const area = document.getElementById('receipt-area');
    if (!sid) { showToast('Please select a student', 'error'); return; }
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const res = await api.get('/fees/student/' + sid);
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load receipt.</div>'; return; }

    const { fees, payments } = res.data.data;
    const student = (this._students || []).find(s => s.id == sid);
    const totalPaid   = fees.filter(f => f.status === 'Paid').reduce((s,f) => s + Number(f.amount), 0);
    const totalUnpaid = fees.filter(f => f.status === 'Unpaid').reduce((s,f) => s + Number(f.amount), 0);

    if (!fees.length) {
      area.innerHTML = '<div class="empty-state" style="padding:2rem;"><div class="empty-icon">💰</div><p>No fee records for this student.</p></div>';
      return;
    }

    area.innerHTML = `
      <div style="padding:1.5rem;border-top:1px solid var(--gray-200);">
        <div style="background:var(--navy);color:white;border-radius:10px;padding:1.25rem 1.5rem;margin-bottom:1.25rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
          <div>
            <div style="font-family:'DM Serif Display',serif;font-size:1.2rem;">${student ? escF(student.name) : 'Student'}</div>
            <div style="font-size:0.8rem;opacity:0.6;">${student ? escF(student.class) : ''}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:0.75rem;opacity:0.5;text-transform:uppercase;letter-spacing:0.05em;">Total Paid</div>
            <div style="font-size:1.4rem;font-weight:700;color:var(--amber-light);">Rs ${totalPaid.toLocaleString()}</div>
            <div style="font-size:0.75rem;opacity:0.5;">Pending: Rs ${totalUnpaid.toLocaleString()}</div>
          </div>
        </div>
        <div class="table-wrap">
        <table>
          <thead><tr><th>Month / Year</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${fees.map(f => `
              <tr>
                <td>${escF(f.month)} ${f.year}</td>
                <td>Rs ${Number(f.amount).toLocaleString()}</td>
                <td><span class="badge ${f.status==='Paid'?'badge-green':'badge-red'}">${f.status}</span></td>
                <td>
                  ${f.status === 'Unpaid'
                    ? `<button class="btn btn-success btn-sm" onclick="Fees.markPaid(${f.id}).then(()=>Fees.loadReceipt())">✅ Mark Paid</button>`
                    : `<button class="btn btn-outline btn-sm" onclick="Fees.markUnpaid(${f.id}).then(()=>Fees.loadReceipt())">↩️ Revert</button>`}
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
        </div>
      </div>`;
  }
};

function escF(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }

window.Fees = Fees;
