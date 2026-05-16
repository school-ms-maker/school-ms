// ─── Timetable Module ─────────────────────────────────────
const Timetable = {
  DAYS: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
  PERIODS: [
    { p:1, label:'Period 1', default:'08:00–08:45' },
    { p:2, label:'Period 2', default:'08:45–09:30' },
    { p:3, label:'Period 3', default:'09:45–10:30' },
    { p:4, label:'Period 4', default:'10:30–11:15' },
    { p:5, label:'Period 5', default:'11:30–12:15' },
    { p:6, label:'Period 6', default:'12:15–13:00' },
    { p:7, label:'Period 7', default:'13:45–14:30' },
    { p:8, label:'Period 8', default:'14:30–15:15' },
  ],
  CLASSES: ['Nursery','KG','Class 1','Class 2','Class 3','Class 4','Class 5','Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12'],
  SUBJECTS: ['Mathematics','English','Urdu','Science','Social Studies','Islamiyat','Computer','Physics','Chemistry','Biology','History','Geography','Pak Studies','Physical Education','Art'],
  _timetableData: {},
  _teachers: [],

  async load() {
    const page = document.getElementById('page-timetable');
    page.innerHTML = `
      <div class="card" style="margin-bottom:1rem;">
        <div class="card-body" style="display:flex;gap:.75rem;align-items:flex-end;flex-wrap:wrap;">
          <div class="filter-group"><label>Select Class</label>
            <select class="filter-select" id="tt-class-sel" onchange="Timetable.loadGrid()" style="min-width:200px;">
              <option value="">— Select Class —</option>
              ${this.CLASSES.map(c => `<option>${c}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn-outline btn-sm no-print" onclick="window.print()">🖨️ Print Timetable</button>
        </div>
      </div>
      <div id="tt-grid-area">
        <div class="empty-state"><span class="empty-icon">🕒</span><p>Select a class to view or edit its timetable.</p></div>
      </div>

      <!-- Slot Edit Modal -->
      <div id="tt-modal" class="modal-overlay hidden">
        <div class="modal" style="max-width:420px;">
          <div class="modal-header">
            <h3 id="tt-modal-title">Edit Timetable Slot</h3>
            <button class="modal-close" onclick="Timetable.closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <input type="hidden" id="tt-slot-id">
            <input type="hidden" id="tt-slot-day">
            <input type="hidden" id="tt-slot-period">
            <div class="form-group"><label>Subject</label>
              <select id="tt-subject" style="width:100%;padding:.72rem 1rem;border:1.5px solid var(--gray-200);border-radius:var(--radius);font-size:.93rem;outline:none;">
                ${this.SUBJECTS.map(s => `<option>${s}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label>Teacher (optional)</label>
              <select id="tt-teacher" style="width:100%;padding:.72rem 1rem;border:1.5px solid var(--gray-200);border-radius:var(--radius);font-size:.93rem;outline:none;background:white;">
                <option value="">— No Teacher —</option>
              </select>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Start Time</label><input type="time" id="tt-start" style="width:100%;padding:.72rem 1rem;border:1.5px solid var(--gray-200);border-radius:var(--radius);font-size:.93rem;outline:none;"></div>
              <div class="form-group"><label>End Time</label><input type="time" id="tt-end" style="width:100%;padding:.72rem 1rem;border:1.5px solid var(--gray-200);border-radius:var(--radius);font-size:.93rem;outline:none;"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-danger btn-sm" id="tt-delete-btn" onclick="Timetable.deleteSlot()" style="margin-right:auto;" class="hidden">🗑️ Clear</button>
            <button class="btn btn-outline" onclick="Timetable.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="Timetable.saveSlot()">Save Slot</button>
          </div>
        </div>
      </div>
    `;
    await this._loadTeachers();
  },

  async _loadTeachers() {
    const res = await api.get('/teachers');
    if (res && res.ok) {
      this._teachers = res.data.data;
      const sel = document.getElementById('tt-teacher');
      if (sel) {
        this._teachers.forEach(t => {
          const o = document.createElement('option');
          o.value = t.id; o.textContent = `${t.name} (${t.subject})`;
          sel.appendChild(o);
        });
      }
    }
  },

  async loadGrid() {
    const cls = document.getElementById('tt-class-sel')?.value;
    const area = document.getElementById('tt-grid-area');
    if (!cls || !area) return;
    area.innerHTML = '<div class="page-loader"><div class="loader-ring"></div></div>';

    const res = await api.get('/timetable?class=' + encodeURIComponent(cls));
    if (!res || !res.ok) { area.innerHTML = '<div class="alert alert-error" style="margin:1.5rem;">Failed to load timetable.</div>'; return; }

    // Index data: { 'Monday-1': { ...slot } }
    this._timetableData = {};
    res.data.data.forEach(slot => { this._timetableData[`${slot.day}-${slot.period}`] = slot; });

    area.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Timetable — ${esc(cls)}</h3><span style="font-size:.78rem;color:var(--gray-400);">Click any cell to add or edit a slot</span></div>
        <div class="tt-grid">
          <table class="tt-table">
            <thead><tr>
              <th>Period</th>
              ${this.DAYS.map(d => `<th>${d}</th>`).join('')}
            </tr></thead>
            <tbody>
              ${this.PERIODS.map(p => `
                <tr>
                  <td>
                    <div style="font-size:.82rem;font-weight:700;">${p.label}</div>
                    <div style="font-size:.68rem;color:var(--gray-400);">${p.default}</div>
                  </td>
                  ${this.DAYS.map(day => {
                    const key = `${day}-${p.p}`;
                    const slot = this._timetableData[key];
                    if (slot) {
                      return `<td><div class="tt-cell filled" onclick="Timetable.openModal('${day}',${p.p},'${esc(cls)}')">
                        <div class="tt-subject">${esc(slot.subject)}</div>
                        ${slot.teacher_name ? `<div class="tt-teacher">👩‍🏫 ${esc(slot.teacher_name)}</div>` : ''}
                        <div class="tt-time">${slot.start_time?.slice(0,5)||''} – ${slot.end_time?.slice(0,5)||''}</div>
                      </div></td>`;
                    }
                    return `<td><div class="tt-cell" onclick="Timetable.openModal('${day}',${p.p},'${esc(cls)}')">＋</div></td>`;
                  }).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  },

  openModal(day, period, cls) {
    this._editingCls = cls;
    const key = `${day}-${period}`;
    const slot = this._timetableData[key];
    const periodInfo = this.PERIODS.find(p => p.p === period);

    document.getElementById('tt-modal-title').textContent = `${day} — ${periodInfo?.label || 'Period '+period}`;
    document.getElementById('tt-slot-id').value     = slot?.id || '';
    document.getElementById('tt-slot-day').value    = day;
    document.getElementById('tt-slot-period').value = period;
    document.getElementById('tt-subject').value     = slot?.subject || this.SUBJECTS[0];
    document.getElementById('tt-teacher').value     = slot?.teacher_id || '';

    const [defStart, defEnd] = (periodInfo?.default || '08:00–08:45').split('–');
    document.getElementById('tt-start').value = slot?.start_time?.slice(0,5) || defStart;
    document.getElementById('tt-end').value   = slot?.end_time?.slice(0,5)   || defEnd;

    const delBtn = document.getElementById('tt-delete-btn');
    if (delBtn) delBtn.classList.toggle('hidden', !slot?.id);

    document.getElementById('tt-modal').classList.remove('hidden');
  },

  closeModal() { document.getElementById('tt-modal').classList.add('hidden'); },

  async saveSlot() {
    const cls    = this._editingCls;
    const day    = document.getElementById('tt-slot-day').value;
    const period = document.getElementById('tt-slot-period').value;
    const subject= document.getElementById('tt-subject').value;
    const teacher= document.getElementById('tt-teacher').value;
    const start  = document.getElementById('tt-start').value;
    const end    = document.getElementById('tt-end').value;

    if (!start || !end) { showToast('Please enter start and end times', 'error'); return; }
    if (start >= end)   { showToast('End time must be after start time', 'error'); return; }

    const res = await api.post('/timetable', {
      class: cls, day, period: Number(period),
      subject, teacher_id: teacher || null,
      start_time: start, end_time: end
    });
    if (!res || !res.ok) { showToast(res?.data?.message || 'Failed to save slot', 'error'); return; }
    showToast('Timetable slot saved!', 'success');
    this.closeModal();
    await this.loadGrid();
  },

  async deleteSlot() {
    const id = document.getElementById('tt-slot-id').value;
    if (!id) { this.closeModal(); return; }
    const res = await api.delete('/timetable/' + id);
    if (!res || !res.ok) { showToast('Failed to delete slot', 'error'); return; }
    showToast('Slot cleared', 'info');
    this.closeModal();
    await this.loadGrid();
  }
};
window.Timetable = Timetable;
