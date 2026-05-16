// ─── Settings Module ──────────────────────────────────────
const Settings = {
  async load() {
    const page = document.getElementById('page-settings');
    const pinSet = localStorage.getItem('sms_pin_set') === '1';

    page.innerHTML = `
      <div style="max-width:640px;">
        <div class="settings-section">
          <h4>🔐 Security</h4>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">PIN Lock</div>
              <div class="setting-row-desc">Require a 4-digit PIN when the session is locked after inactivity (15 minutes).</div>
            </div>
            <div style="display:flex;align-items:center;gap:.75rem;">
              <span class="badge ${pinSet ? 'badge-green' : 'badge-gray'}">${pinSet ? '✅ Active' : '○ Not Set'}</span>
              <button class="btn btn-outline btn-sm" onclick="Settings.openPinSetup()">${pinSet ? '🔄 Change PIN' : '➕ Set PIN'}</button>
            </div>
          </div>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Lock Screen Now</div>
              <div class="setting-row-desc">Immediately lock the dashboard and require PIN to re-enter.</div>
            </div>
            <button class="btn btn-outline btn-sm" onclick="PinLock.lock()" ${!pinSet ? 'disabled title="Set a PIN first"' : ''}>🔐 Lock Now</button>
          </div>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Auto-lock Timeout</div>
              <div class="setting-row-desc">System auto-locks after 15 minutes of inactivity when PIN is active.</div>
            </div>
            <span class="badge badge-amber">15 minutes</span>
          </div>
        </div>

        <div class="settings-section">
          <h4>👤 Account</h4>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Admin Username</div>
              <div class="setting-row-desc" id="settings-username">${esc(Auth.getAdmin()?.username || 'admin')}</div>
            </div>
            <span class="badge badge-navy">Administrator</span>
          </div>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Sign Out</div>
              <div class="setting-row-desc">End your session and return to the login screen.</div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="app.logout()">🚪 Logout</button>
          </div>
        </div>

        <div class="settings-section">
          <h4>ℹ️ System Info</h4>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Version</div>
              <div class="setting-row-desc">EduManage School Management System</div>
            </div>
            <span class="badge badge-purple">v3.0 Final</span>
          </div>
          <div class="setting-row">
            <div class="setting-row-info">
              <div class="setting-row-label">Modules</div>
              <div class="setting-row-desc">Students · Teachers · Attendance · Exams · Timetable · Fees</div>
            </div>
            <span class="badge badge-green">All Active</span>
          </div>
        </div>
      </div>
    `;
  },

  openPinSetup() {
    PinLock.openSetup();
  }
};
window.Settings = Settings;
