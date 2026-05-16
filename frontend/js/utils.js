// ─── Toast ────────────────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) { container = document.createElement('div'); container.id = 'toast-container'; document.body.appendChild(container); }
  const icons = { success:'✅', error:'❌', info:'ℹ️', warning:'⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]||''}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.cssText = 'opacity:0;transform:translateX(20px);transition:all .3s ease;'; setTimeout(() => toast.remove(), 300); }, duration);
}

// ─── Confirm Dialog ───────────────────────────────────────
function showConfirm(message, name, onConfirm, type = 'danger') {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const icon = type === 'danger' ? '🗑️' : '⚠️';
  overlay.innerHTML = `
    <div class="modal" style="max-width:380px;">
      <div class="modal-body">
        <div class="confirm-body">
          <div class="confirm-icon-wrap ${type}">${icon}</div>
          <h4>Are you sure?</h4>
          <p>${message} <strong>${name}</strong>?<br><span style="font-size:.78rem;color:var(--gray-400);display:block;margin-top:.3rem;">This action cannot be undone.</span></p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" id="c-cancel">Cancel</button>
        <button class="btn btn-danger" id="c-ok">Yes, Delete</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#c-cancel').onclick = () => overlay.remove();
  overlay.querySelector('#c-ok').onclick = () => { overlay.remove(); onConfirm(); };
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
}

// ─── Field validation helpers ─────────────────────────────
function clearFormErrors(formEl) {
  formEl.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
  formEl.querySelectorAll('.field-error').forEach(el => el.remove());
}
function showFieldError(inputEl, message) {
  inputEl.classList.add('error');
  const err = document.createElement('div');
  err.className = 'field-error'; err.textContent = message;
  inputEl.closest('.form-group')?.appendChild(err) || inputEl.parentNode.appendChild(err);
}
function validateStudentForm(form) {
  clearFormErrors(form); let valid = true;
  const name = form.querySelector('[name="name"]');
  const father = form.querySelector('[name="father_name"]');
  const phone = form.querySelector('[name="phone"]');
  const cls = form.querySelector('[name="class"]');
  if (!name?.value.trim())   { showFieldError(name, 'Student name is required'); valid = false; }
  if (!father?.value.trim()) { showFieldError(father, 'Father name is required'); valid = false; }
  if (!phone?.value.trim())  { showFieldError(phone, 'Phone is required'); valid = false; }
  else if (!/^[0-9+\-() ]{7,20}$/.test(phone.value.trim())) { showFieldError(phone, 'Invalid phone number'); valid = false; }
  if (!cls?.value.trim())    { showFieldError(cls, 'Class is required'); valid = false; }
  return valid;
}

// ─── Format date ──────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return isNaN(d) ? dateStr : d.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
}

// ─── HTML escape ──────────────────────────────────────────
function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// ─── Grade badge HTML ─────────────────────────────────────
function gradeBadge(grade) {
  const cls = { A:'grade-A', B:'grade-B', C:'grade-C', F:'grade-F' }[grade] || 'badge-gray';
  return `<span class="badge ${cls}">${grade || '—'}</span>`;
}

// ─── Currency format ──────────────────────────────────────
function fmtRs(n) { return 'Rs ' + Number(n || 0).toLocaleString(); }

window.showToast = showToast;
window.showConfirm = showConfirm;
window.clearFormErrors = clearFormErrors;
window.showFieldError = showFieldError;
window.validateStudentForm = validateStudentForm;
window.formatDate = formatDate;
window.esc = esc;
window.gradeBadge = gradeBadge;
window.fmtRs = fmtRs;
