// ─── Students Module ──────────────────────────────────────
const Students = {
  allStudents: [],
  searchTimeout: null,

  async load() {
    const page = document.getElementById('page-students');
    page.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Student Records</h3>
          <button class="btn btn-amber" onclick="Students.openAddModal()">➕ Add Student</button>
        </div>
        <div style="padding:1rem 1.5rem;border-bottom:1px solid var(--gray-200);display:flex;gap:1rem;align-items:center;flex-wrap:wrap;">
          <div class="search-bar">
            <span class="search-icon">🔍</span>
            <input type="text" id="student-search" placeholder="Search students…" oninput="Students.handleSearch(this.value)">
          </div>
          <span id="student-count" style="font-size:0.82rem;color:var(--gray-400);margin-left:auto;"></span>
        </div>
        <div class="table-wrap">
          <div id="students-table-area">
            <div class="page-loader"><div class="loader-ring"></div></div>
          </div>
        </div>
      </div>
      <!-- Add/Edit Modal -->
      <div id="student-modal" class="modal-overlay hidden">
        <div class="modal">
          <div class="modal-header">
            <h3 id="modal-title">Add Student</h3>
            <button class="modal-close" onclick="Students.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div id="modal-alert" class="hidden"></div>
            <form id="student-form" autocomplete="off">
              <input type="hidden" name="id" id="student-id">
              <div class="form-group">
                <label>Student Name</label>
                <input type="text" name="name" id="s-name" placeholder="e.g. Ahmed Ali">
              </div>
              <div class="form-group">
                <label>Father's Name</label>
                <input type="text" name="father_name" id="s-father" placeholder="e.g. Muhammad Ali">
              </div>
              <div class="form-group">
                <label>Phone Number</label>
                <input type="text" name="phone" id="s-phone" placeholder="e.g. 0300-1234567">
              </div>
              <div class="form-group">
                <label>Class</label>
                <select name="class" id="s-class">
                  <option value="">— Select Class —</option>
                  ${['Nursery','KG','1','2','3','4','5','6','7','8','9','10','11','12']
                    .map(c => `<option value="${c === 'Nursery' || c === 'KG' ? c : 'Class ' + c}">${c === 'Nursery' || c === 'KG' ? c : 'Class ' + c}</option>`).join('')}
                </select>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" onclick="Students.closeModal()">Cancel</button>
            <button class="btn btn-primary" id="modal-save-btn" onclick="Students.saveStudent()">
              <span id="save-btn-text">Save Student</span>
              <span id="save-btn-spinner" class="spinner hidden"></span>
            </button>
          </div>
        </div>
      </div>
    `;

    await this.fetchAndRender();
  },

  async fetchAndRender(search = '') {
    const area = document.getElementById('students-table-area');
    if (!area) return;

    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await api.get(`/students${query}`);

    if (!res || !res.ok) {
      area.innerHTML = `<div class="alert alert-error" style="margin:1.5rem;">Failed to load students. Please try again.</div>`;
      return;
    }

    this.allStudents = res.data.data;
    const count = document.getElementById('student-count');
    if (count) count.textContent = `${this.allStudents.length} student${this.allStudents.length !== 1 ? 's' : ''} found`;

    this.renderTable(this.allStudents);
  },

  renderTable(students) {
    const area = document.getElementById('students-table-area');
    if (!area) return;

    if (students.length === 0) {
      area.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🎓</div>
          <p>No students found.<br>Click "Add Student" to get started.</p>
        </div>`;
      return;
    }

    area.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Student Name</th>
            <th>Father's Name</th>
            <th>Phone</th>
            <th>Class</th>
            <th>Enrolled</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${students.map((s, i) => `
            <tr>
              <td style="color:var(--gray-400);font-size:0.8rem;">${i + 1}</td>
              <td><strong>${this.escHtml(s.name)}</strong></td>
              <td>${this.escHtml(s.father_name)}</td>
              <td style="font-family:monospace;font-size:0.85rem;">${this.escHtml(s.phone)}</td>
              <td><span class="badge badge-navy">${this.escHtml(s.class)}</span></td>
              <td style="color:var(--gray-400);font-size:0.82rem;">${formatDate(s.created_at)}</td>
              <td>
                <div class="td-actions">
                  <button class="btn btn-outline btn-sm" onclick="Students.openEditModal(${s.id})">✏️ Edit</button>
                  <button class="btn btn-danger btn-sm" onclick="Students.deleteStudent(${s.id}, '${this.escHtml(s.name)}')">🗑️</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>`;
  },

  handleSearch(value) {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => this.fetchAndRender(value), 350);
  },

  openAddModal() {
    document.getElementById('modal-title').textContent = 'Add New Student';
    document.getElementById('student-id').value = '';
    document.getElementById('student-form').reset();
    document.getElementById('save-btn-text').textContent = 'Save Student';
    const alert = document.getElementById('modal-alert');
    alert.className = 'hidden';
    clearFormErrors(document.getElementById('student-form'));
    document.getElementById('student-modal').classList.remove('hidden');
  },

  async openEditModal(id) {
    document.getElementById('modal-title').textContent = 'Edit Student';
    document.getElementById('save-btn-text').textContent = 'Update Student';
    clearFormErrors(document.getElementById('student-form'));
    document.getElementById('modal-alert').className = 'hidden';
    document.getElementById('student-modal').classList.remove('hidden');

    const res = await api.get(`/students/${id}`);
    if (!res || !res.ok) {
      showToast('Could not load student data', 'error');
      this.closeModal();
      return;
    }

    const s = res.data.data;
    document.getElementById('student-id').value = s.id;
    document.getElementById('s-name').value = s.name;
    document.getElementById('s-father').value = s.father_name;
    document.getElementById('s-phone').value = s.phone;
    document.getElementById('s-class').value = s.class;
  },

  closeModal() {
    document.getElementById('student-modal').classList.add('hidden');
  },

  async saveStudent() {
    const form = document.getElementById('student-form');
    if (!validateStudentForm(form)) return;

    const id = document.getElementById('student-id').value;
    const payload = {
      name: document.getElementById('s-name').value.trim(),
      father_name: document.getElementById('s-father').value.trim(),
      phone: document.getElementById('s-phone').value.trim(),
      class: document.getElementById('s-class').value.trim(),
    };

    const saveBtn = document.getElementById('modal-save-btn');
    const btnText = document.getElementById('save-btn-text');
    const spinner = document.getElementById('save-btn-spinner');
    const alertEl = document.getElementById('modal-alert');

    saveBtn.disabled = true;
    spinner.classList.remove('hidden');
    alertEl.className = 'hidden';

    let res;
    if (id) {
      res = await api.put(`/students/${id}`, payload);
    } else {
      res = await api.post('/students', payload);
    }

    saveBtn.disabled = false;
    spinner.classList.add('hidden');

    if (!res || !res.ok) {
      // Show field-level errors if provided
      if (res?.data?.errors) {
        res.data.errors.forEach(err => {
          const field = form.querySelector(`[name="${err.path}"]`);
          if (field) showFieldError(field, err.msg);
        });
      } else {
        alertEl.className = 'alert alert-error';
        alertEl.textContent = res?.data?.message || 'Failed to save. Please try again.';
      }
      return;
    }

    this.closeModal();
    showToast(id ? 'Student updated successfully!' : 'Student added successfully!', 'success');
    await this.fetchAndRender(document.getElementById('student-search')?.value || '');
  },

  async deleteStudent(id, name) {
    showConfirm('Are you sure you want to permanently delete', name, async () => {
      const res = await api.delete(`/students/${id}`);
      if (!res || !res.ok) {
        showToast('Failed to delete student', 'error');
        return;
      }
      showToast(`${name} has been deleted`, 'success');
      await this.fetchAndRender(document.getElementById('student-search')?.value || '');
    });
  },

  escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};

window.Students = Students;
