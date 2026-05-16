// ─── Auth Module ──────────────────────────────────────────
const Auth = {
  getAdmin() { try { return JSON.parse(localStorage.getItem('sms_admin')); } catch { return null; } },
  isLoggedIn() { return !!localStorage.getItem('sms_token'); },
  save(token, admin) {
    localStorage.setItem('sms_token', token);
    localStorage.setItem('sms_admin', JSON.stringify(admin));
  },
  logout() {
    localStorage.removeItem('sms_token');
    localStorage.removeItem('sms_admin');
    localStorage.removeItem('sms_pin_set');
  },
  async verify() {
    if (!this.isLoggedIn()) return false;
    const res = await api.get('/auth/verify');
    return res && res.ok;
  }
};

function initLoginForm() {
  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');
  if (!form || form._bound) return;
  form._bound = true;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = form.querySelector('#username').value.trim();
    const password = form.querySelector('#password').value;
    errorEl.classList.add('hidden');

    if (!username || !password) {
      errorEl.textContent = 'Please enter your username and password';
      errorEl.classList.remove('hidden');
      return;
    }

    const btnText    = document.getElementById('login-btn-text');
    const btnSpinner = document.getElementById('login-btn-spinner');
    const submitBtn  = form.querySelector('button[type=submit]');
    btnText.textContent = 'Signing in…';
    btnSpinner.classList.remove('hidden');
    submitBtn.disabled = true;

    const res = await api.post('/auth/login', { username, password });

    btnText.textContent = 'Sign In';
    btnSpinner.classList.add('hidden');
    submitBtn.disabled = false;

    if (!res || !res.ok) {
      errorEl.textContent = res?.data?.message || 'Login failed. Try again.';
      errorEl.classList.remove('hidden');
      return;
    }

    Auth.save(res.data.token, res.data.admin);
    if (res.data.pinSet) localStorage.setItem('sms_pin_set', '1');
    showToast('Welcome back, ' + res.data.admin.username + '! 👋', 'success');
    window.app.showApp();
  });
}

window.Auth = Auth;
window.initLoginForm = initLoginForm;
