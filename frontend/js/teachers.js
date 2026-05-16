// ─── Teachers Module ──────────────────────────────────────
const Teachers = {
  async load() {
    const page = document.getElementById('page-teachers');
    page.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Teacher & Staff Records</h3>
          <button class="btn btn-amber" onclick="Teachers.openAddModal()">➕ Add Teacher</button>
        </div>
        <div style="padding:1rem 1.5rem;border-bottom:1px solid var(--gray-200);display:flex;gap:1rem;align-items:center;flex-wrap:wrap;">
          <div class="search-bar">
            <span class="search-icon">🔍</span>
            <input type="text" id="teacher-search" placeholder="Search teachers…" oninput="Teachers.handleSearch(this.value)">
          </div>
          <span id="teacher-count" style="font-size:0.82rem;color:var(--gray-400);margin-left:auto;"></span>
        </div>
        <div class="table-wrap">
          <div id="teachers-table-area"><div class="page-loader"><div class="loader-ring"></div></div></div>
        </div>
      </div>
      <!-- Modal -->
      <div id="teacher-modal" class="modal-overlay hidden">
        <div class="modal">
          <div class="modal-header">
            <h3 id="t-modal-title">Add Teacher</h3>
            <button class="modal-close" onclick="Teachers.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="t-modal-alert" class="hidden"></div>
            <form id="teacher-form" autocomplete="off">
              <input type="hidden" name="id" id="t-id">
              <div class="form-group"><label>Full Name</label><input type="text" name="name" id="t-name" placeholder="e.g. Mr. Hassan Khan"></div>
              <div class="form-group"><label>Subject</label><input type="text" name="subject" id="t-subject" placeholder="e.g. Mathematics"></div>
              <div class="form-group"><label>Phone</label><input type="text" name="phone" id="t-phone" placeholder="e.g. 0300-1234567"></div>
              <div class="form-group"><label>Monthly Salary (Rs)</label><input type="number" name="salary" id="t-salary" placeholder="e.g. 25000" min="0"></div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="Teachers.closeModal()">Cancel</button>
            <button class="btn btn-primary" id="t-save-btn" onclick="Teachers.save()">
              <span id="t-save-text">Save Teacher</span>
              <span id="t-save-spinner" class="spinner hidden"></span>
            </button>
          </div>
        </div>
      </div>
    `;
    this.searchTimeout = null;
    await this.fetchAndRender();
  },

  searchTimeout: null,

  async fetchAndRender(search = '') {
    const area = document.getElementById('teachers-table-area');
    if (!area) return;
    const q = search ? '?search=' + encodeURIComponent(search) : '';
    const res = await api.get('/teachers' + q);
    if (!res || !res.ok) {
      area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load teachers.</div>';
      return;
    }
    const teachers = res.data.data;
    const count = document.getElementById('teacher-count');
    if (count) count.textContent = `${teachers.length} staff member${teachers.length !== 1 ? 's' : ''}`;

    if (!teachers.length) {
      area.innerHTML = '<div class="empty-state"><div class="empty-icon">👩‍🏫</div><p>No teachers found.<br>Click "Add Teacher" to get started.</p></div>';
      return;
    }
    area.innerHTML = `
      <table>
        <thead><tr><th>#</th><th>Name</th><th>Subject</th><th>Phone</th><th>Monthly Salary</th><th>Joined</th><th>Actions</th></tr></thead>
        <tbody>
          ${teachers.map((t, i) => `
            <tr>
              <td style="color:var(--gray-400);font-size:0.8rem;">${i+1}</td>
              <td><strong>${esc(t.name)}</strong></td>
              <td><span class="badge badge-amber">${esc(t.subject)}</span></td>
              <td style="font-family:monospace;font-size:0.85rem;">${esc(t.phone)}</td>
              <td><strong>Rs ${Number(t.salary).toLocaleString()}</strong></td>
              <td style="color:var(--gray-400);font-size:0.82rem;">${formatDate(t.created_at)}</td>
              <td>
                <div class="td-actions">
                  <button class="btn btn-outline btn-sm" onclick="Teachers.openEditModal(${t.id})">✏️ Edit</button>
                  <button class="btn btn-danger btn-sm" onclick="Teachers.deleteTeacher(${t.id},'${esc(t.name)}')">🗑️</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  },

  handleSearch(v) {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.fetchAndRender(v), 350);
  },

  openAddModal() {
    document.getElementById('t-modal-title').textContent = 'Add New Teacher';
    document.getElementById('t-id').value = '';
    document.getElementById('teacher-form').reset();
    document.getElementById('t-save-text').textContent = 'Save Teacher';
    document.getElementById('t-modal-alert').className = 'hidden';
    clearFormErrors(document.getElementById('teacher-form'));
    document.getElementById('teacher-modal').classList.remove('hidden');
  },

  async openEditModal(id) {
    document.getElementById('t-modal-title').textContent = 'Edit Teacher';
    document.getElementById('t-save-text').textContent = 'Update Teacher';
    document.getElementById('t-modal-alert').className = 'hidden';
    clearFormErrors(document.getElementById('teacher-form'));
    document.getElementById('teacher-modal').classList.remove('hidden');
    const res = await api.get('/teachers/' + id);
    if (!res || !res.ok) { showToast('Could not load teacher data', 'error'); this.closeModal(); return; }
    const t = res.data.data;
    document.getElementById('t-id').value = t.id;
    document.getElementById('t-name').value = t.name;
    document.getElementById('t-subject').value = t.subject;
    document.getElementById('t-phone').value = t.phone;
    document.getElementById('t-salary').value = t.salary;
  },

  closeModal() { document.getElementById('teacher-modal').classList.add('hidden'); },

  async save() {
    const form = document.getElementById('teacher-form');
    clearFormErrors(form);
    let valid = true;
    const name    = form.querySelector('#t-name');
    const subject = form.querySelector('#t-subject');
    const phone   = form.querySelector('#t-phone');
    const salary  = form.querySelector('#t-salary');
    if (!name.value.trim())    { showFieldError(name, 'Name is required'); valid = false; }
    if (!subject.value.trim()) { showFieldError(subject, 'Subject is required'); valid = false; }
    if (!phone.value.trim())   { showFieldError(phone, 'Phone is required'); valid = false; }
    else if (!/^[0-9+\-() ]{7,20}$/.test(phone.value.trim())) { showFieldError(phone, 'Invalid phone number'); valid = false; }
    if (!salary.value || isNaN(salary.value) || Number(salary.value) < 0) { showFieldError(salary, 'Enter a valid salary'); valid = false; }
    if (!valid) return;

    const id = document.getElementById('t-id').value;
    const payload = { name: name.value.trim(), subject: subject.value.trim(), phone: phone.value.trim(), salary: salary.value };
    const btn = document.getElementById('t-save-btn');
    const spinner = document.getElementById('t-save-spinner');
    btn.disabled = true; spinner.classList.remove('hidden');

    const res = id ? await api.put('/teachers/' + id, payload) : await api.post('/teachers', payload);
    btn.disabled = false; spinner.classList.add('hidden');

    if (!res || !res.ok) {
      if (res?.data?.errors) res.data.errors.forEach(e => { const f = form.querySelector('[name="'+e.path+'"]'); if (f) showFieldError(f, e.msg); });
      else { const al = document.getElementById('t-modal-alert'); al.className = 'alert alert-error'; al.textContent = res?.data?.message || 'Save failed'; }
      return;
    }
    this.closeModal();
    showToast(id ? 'Teacher updated!' : 'Teacher added!', 'success');
    await this.fetchAndRender(document.getElementById('teacher-search')?.value || '');
  },

  async deleteTeacher(id, name) {
    showConfirm('Are you sure you want to permanently delete', name, async () => {
      const res = await api.delete('/teachers/' + id);
      if (!res || !res.ok) { showToast('Failed to delete teacher', 'error'); return; }
      showToast(name + ' has been deleted', 'success');
      await this.fetchAndRender(document.getElementById('teacher-search')?.value || '');
    });
  }
};

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

window.Teachers = Teachers;
