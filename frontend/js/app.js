// ─── App Router ───────────────────────────────────────────
const app = {
  currentPage: null,

  async init() {
    if (Auth.isLoggedIn()) {
      const valid = await Auth.verify();
      if (valid) {
        // Check if PIN is needed on page load
        const res = await api.get('/auth/pin/status');
        if (res?.ok && res.data.pinSet) {
          localStorage.setItem('sms_pin_set', '1');
        } else {
          localStorage.removeItem('sms_pin_set');
        }
        this.showApp();
        return;
      }
    }
    this.showLogin();
  },

  showLogin() {
    document.getElementById('login-page').classList.remove('hidden');
    document.getElementById('app').classList.add('hidden');
    document.getElementById('pin-screen').classList.add('hidden');
    initLoginForm();
  },

  showApp() {
    document.getElementById('login-page').classList.add('hidden');
    document.getElementById('pin-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    const admin = Auth.getAdmin();
    if (admin) {
      const nameEl   = document.getElementById('sidebar-admin-name');
      const avatarEl = document.getElementById('sidebar-admin-avatar');
      if (nameEl)   nameEl.textContent   = admin.username;
      if (avatarEl) avatarEl.textContent = admin.username.charAt(0).toUpperCase();
    }
    PinLock.init();
    this.navigate('dashboard');
  },

  navigate(page) {
    // Update nav active state
    document.querySelectorAll('.nav-item[data-page]').forEach(item =>
      item.classList.toggle('active', item.dataset.page === page)
    );

    const titles = {
      dashboard:  'Dashboard',
      students:   'Student Management',
      teachers:   'Teachers & Staff',
      attendance: 'Attendance',
      exams:      'Exams & Results',
      timetable:  'Class Timetable',
      fees:       'Fee Management',
      settings:   'Settings',
    };
    const topTitle = document.getElementById('topbar-title');
    if (topTitle) topTitle.textContent = titles[page] || page;

    // Switch pages
    document.querySelectorAll('.page-section').forEach(p => p.classList.add('hidden'));
    const pageEl = document.getElementById('page-' + page);
    if (pageEl) pageEl.classList.remove('hidden');
    this.currentPage = page;

    // Close mobile sidebar
    this.closeSidebar();

    // Load module
    const loaders = { dashboard, students: Students, teachers: Teachers, attendance: Attendance, exams: Exams, timetable: Timetable, fees: Fees, settings: Settings };
    const mod = loaders[page];
    if (mod && typeof mod.load === 'function') mod.load();
  },

  toggleSidebar() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    const isOpen = sb.classList.contains('open');
    sb.classList.toggle('open', !isOpen);
    bd.classList.toggle('hidden', isOpen);
  },

  closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.add('hidden');
  },

  logout() {
    showConfirm('Sign out of', 'EduManage?', () => {
      localStorage.removeItem('sms_pin_set');
      Auth.logout();
      showToast('Signed out successfully', 'info');
      this.showLogin();
    }, 'warning');
  }
};

// Fix for dashboard module reference
const dashboard = Dashboard;

window.app = app;
document.addEventListener('DOMContentLoaded', () => app.init());
