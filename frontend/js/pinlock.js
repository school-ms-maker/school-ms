// ─── PIN Lock System ──────────────────────────────────────
const PinLock = {
  _entry: '',
  _inactivityTimer: null,
  _inactivityMs: 15 * 60 * 1000, // 15 min
  _isSetup: false,  // true = we're in setup mode (not verify)

  init() {
    this._resetInactivityTimer();
    ['click','keydown','mousemove','touchstart'].forEach(ev =>
      document.addEventListener(ev, () => this._resetInactivityTimer(), { passive: true })
    );
  },

  _resetInactivityTimer() {
    clearTimeout(this._inactivityTimer);
    this._inactivityTimer = setTimeout(() => {
      // Only auto-lock if app is visible and PIN is set
      const pinSet = localStorage.getItem('sms_pin_set') === '1';
      const appVisible = !document.getElementById('app').classList.contains('hidden');
      if (appVisible && pinSet) this.lock();
    }, this._inactivityMs);
  },

  lock() {
    this._isSetup = false;
    this._entry = '';
    this._refreshDots();
    document.getElementById('pin-error').classList.add('hidden');
    document.getElementById('pin-subtitle').textContent = 'Enter your 4-digit PIN to continue';
    document.getElementById('app').classList.add('hidden');
    document.getElementById('pin-screen').classList.remove('hidden');
  },

  unlock() {
    document.getElementById('pin-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    this._entry = '';
    this._refreshDots();
  },

  openSetup() {
    this._isSetup = true;
    this._entry = '';
    this._refreshDots();
    document.getElementById('pin-error').classList.add('hidden');
    document.getElementById('pin-subtitle').textContent = 'Enter a new 4-digit PIN';
    document.getElementById('app').classList.add('hidden');
    document.getElementById('pin-screen').classList.remove('hidden');
  },

  press(digit) {
    if (this._entry.length >= 4) return;
    this._entry += digit;
    this._refreshDots();
    if (this._entry.length === 4) setTimeout(() => this.submit(), 150);
  },

  clear() {
    this._entry = this._entry.slice(0, -1);
    this._refreshDots();
    document.getElementById('pin-error').classList.add('hidden');
  },

  _refreshDots() {
    for (let i = 0; i < 4; i++) {
      const dot = document.getElementById('pd-' + i);
      if (dot) dot.classList.toggle('filled', i < this._entry.length);
    }
  },

  async submit() {
    if (this._entry.length < 4) return;

    if (this._isSetup) {
      // Setting a new PIN
      const res = await api.post('/auth/pin/set', { pin: this._entry });
      if (!res || !res.ok) {
        this._showError(res?.data?.message || 'Failed to set PIN');
        return;
      }
      localStorage.setItem('sms_pin_set', '1');
      showToast('PIN set successfully! 🔐', 'success');
      this.unlock();
    } else {
      // Verifying PIN
      const pinSet = localStorage.getItem('sms_pin_set') === '1';
      if (!pinSet) { this.unlock(); return; }

      const res = await api.post('/auth/pin/verify', { pin: this._entry });
      if (!res || !res.ok) {
        this._showError('Incorrect PIN. Try again.');
        return;
      }
      this.unlock();
    }
  },

  _showError(msg) {
    this._entry = '';
    this._refreshDots();
    const el = document.getElementById('pin-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  },

  signOut() {
    Auth.logout();
    document.getElementById('pin-screen').classList.add('hidden');
    document.getElementById('login-page').classList.remove('hidden');
    showToast('Signed out', 'info');
  }
};

window.PinLock = PinLock;
