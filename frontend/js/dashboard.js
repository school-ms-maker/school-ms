// ─── Dashboard ────────────────────────────────────────────
const Dashboard = {
  async load() {
    const page = document.getElementById('page-dashboard');
    const hr = new Date().getHours();
    const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';
    const admin = Auth.getAdmin();

    page.innerHTML = `
      <div class="welcome-card">
        <div>
          <h2>${greeting}, ${esc(admin?.username || 'Admin')} 👋</h2>
          <p>Here's your school's live overview</p>
          <div class="welcome-time">${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
        </div>
      </div>

      <div class="stats-grid" id="stats-grid">
        ${['🎓 Total Students navy','👩‍🏫 Total Teachers amber','✅ Fees Collected green','⏳ Fees Pending red','📝 Total Exams blue','📅 Today Attendance purple']
          .map(s => { const [icon,...rest] = s.split(' '); const color = rest.pop(); const label = rest.join(' ');
            return `<div class="stat-card"><div class="stat-icon ${color}">${icon}</div><div class="stat-info"><div class="stat-label">${label}</div><div class="stat-value" id="ds-${label.replace(/ /g,'-').toLowerCase()}"><span class="stat-loading"></span></div></div></div>`;
          }).join('')}
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-bottom:1rem;" class="dashboard-grid">
        <div class="card">
          <div class="card-header"><h3>Attendance Overview</h3></div>
          <div class="card-body" id="dash-att-chart">
            <div class="page-loader"><div class="loader-ring"></div></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Quick Actions</h3></div>
          <div class="card-body">
            <div style="display:flex;flex-direction:column;gap:.6rem;">
              <button class="btn btn-primary" onclick="app.navigate('students')" style="justify-content:flex-start;">🎓 &nbsp;Add New Student</button>
              <button class="btn btn-outline" onclick="app.navigate('teachers')" style="justify-content:flex-start;">👩‍🏫 &nbsp;Manage Teachers</button>
              <button class="btn btn-outline" onclick="app.navigate('attendance')" style="justify-content:flex-start;">📅 &nbsp;Mark Attendance</button>
              <button class="btn btn-outline" onclick="app.navigate('exams')" style="justify-content:flex-start;">📝 &nbsp;Manage Exams</button>
              <button class="btn btn-outline" onclick="app.navigate('fees')" style="justify-content:flex-start;">💰 &nbsp;Fee Management</button>
              <button class="btn btn-outline" onclick="app.navigate('timetable')" style="justify-content:flex-start;">🕒 &nbsp;View Timetable</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Load stats
    const res = await api.get('/students/stats/summary');
    if (res && res.ok) {
      const d = res.data.data;
      this._setStat('total-students',  d.totalStudents);
      this._setStat('total-teachers',  d.totalTeachers);
      this._setStat('fees-collected',  fmtRs(d.totalCollected), 'sm-val');
      this._setStat('fees-pending',    fmtRs(d.totalPending), 'sm-val');
      this._setStat('total-exams',     d.totalExams);
      const att = d.attendancePct !== null ? d.attendancePct + '%' : 'N/A';
      this._setStat('today-attendance', att);
      this._renderAttBar(d.attendancePct);
    }

    // Load 7-day attendance chart
    this._loadAttChart();

    // Responsive dashboard grid
    const updateGrid = () => {
      const grid = document.querySelector('.dashboard-grid');
      if (grid) grid.style.gridTemplateColumns = window.innerWidth < 700 ? '1fr' : '1fr 1fr';
    };
    updateGrid();
    window.addEventListener('resize', updateGrid);
  },

  _setStat(id, val, extra = '') {
    const el = document.getElementById('ds-' + id);
    if (el) { el.textContent = val; if (extra) el.classList.add(extra); }
  },

  _renderAttBar(pct) {
    const el = document.getElementById('ds-today-attendance');
    if (!el || pct === null) return;
    const parent = el.closest('.stat-info');
    if (parent) {
      parent.insertAdjacentHTML('beforeend', `
        <div class="attendance-bar-wrap" style="margin-top:.5rem;">
          <div class="attendance-bar" style="width:${pct}%"></div>
        </div>`);
    }
  },

  async _loadAttChart() {
    const area = document.getElementById('dash-att-chart');
    if (!area) return;
    // Build last 7 days attendance summary
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.push(d.toISOString().split('T')[0]);
    }
    // Fetch attendance for each day
    const results = await Promise.all(days.map(date => api.get(`/attendance?date=${date}`)));
    const bars = days.map((date, i) => {
      const res = results[i];
      if (!res || !res.ok || !res.data.data.length) return { date, pct: 0, present: 0, total: 0 };
      const all = res.data.data;
      const present = all.filter(s => s.status === 'Present').length;
      const total = all.length;
      return { date, pct: total ? Math.round((present/total)*100) : 0, present, total };
    });
    const maxPct = Math.max(...bars.map(b => b.pct), 1);
    area.innerHTML = `
      <div style="font-size:.78rem;color:var(--gray-400);margin-bottom:.75rem;">Last 7 days attendance rate</div>
      <div class="mini-chart">
        ${bars.map(b => {
          const h = Math.max((b.pct / maxPct) * 100, 4);
          const label = new Date(b.date).toLocaleDateString('en-US',{weekday:'short'});
          const color = b.pct >= 75 ? 'var(--green)' : b.pct >= 50 ? 'var(--amber)' : 'var(--red)';
          return `<div class="mini-bar" style="height:${h}%;background:${color};" title="${label}: ${b.pct}% (${b.present}/${b.total})" data-label="${label} ${b.pct}%"></div>`;
        }).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:.4rem;">
        ${bars.map(b => `<span style="font-size:.65rem;color:var(--gray-400);flex:1;text-align:center;">${new Date(b.date).toLocaleDateString('en-US',{weekday:'short'})}</span>`).join('')}
      </div>`;
  }
};
window.Dashboard = Dashboard;
