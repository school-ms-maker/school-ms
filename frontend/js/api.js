// ─── API Client ────────────────────────────────────────────
const API_BASE = '/api';

const api = {
  // Get stored token
  getToken() {
    return localStorage.getItem('sms_token');
  },

  // Default headers
  headers() {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },

  // Generic request
  async request(method, path, body = null) {
    const options = {
      method,
      headers: this.headers(),
    };
    if (body) options.body = JSON.stringify(body);

    try {
      const res = await fetch(`${API_BASE}${path}`, options);
      const data = await res.json();

      // Token expired or invalid
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('sms_token');
        localStorage.removeItem('sms_admin');
        window.app && window.app.showLogin();
        return null;
      }

      return { ok: res.ok, status: res.status, data };
    } catch (err) {
      console.error('API Error:', err);
      return { ok: false, data: { message: 'Network error. Check your connection.' } };
    }
  },

  get: (path) => api.request('GET', path),
  post: (path, body) => api.request('POST', path, body),
  put: (path, body) => api.request('PUT', path, body),
  delete: (path) => api.request('DELETE', path),
};

window.api = api;
