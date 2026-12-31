const routeTemplates = {
  home: '',
  messages: '',
  exercises: '',
  resources: '',
  settings: '',
  consent: ''
};

const session = (() => {
  try {
    const raw = localStorage.getItem('relationship-app:session');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

function authHeaders() {
  const headers = new Headers();
  if (session?.token) headers.set('x-household-token', session.token);
  if (session?.profileId) headers.set('x-profile-id', session.profileId);
  return headers;
}

async function loadExercises() {
  const list = document.getElementById('exercise-list');
  const detail = document.getElementById('exercise-detail');
  if (!list || !detail) return;
  list.innerHTML = '<p class="tag">Loading...</p>';
  detail.innerHTML = '';
  try {
    const res = await fetch('/api/relationship/exercises', { headers: authHeaders() });
    if (!res.ok) throw new Error('not ok');
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      list.innerHTML = '<p class="tag">No exercises yet.</p>';
      return;
    }
    list.innerHTML = items.map(item => `<div style="margin-top:8px;"><a class="btn secondary" href="#exercises/${item.id}">${escapeHtml(item.title || item.id)}</a></div>`).join('');
  } catch {
    list.innerHTML = '<p class="tag">Unable to load exercises.</p>';
  }
}

async function loadResources() {
  const list = document.getElementById('resource-list');
  const detail = document.getElementById('resource-detail');
  if (!list || !detail) return;
  list.innerHTML = '<p class="tag">Loading...</p>';
  detail.innerHTML = '';
  try {
    const res = await fetch('/api/relationship/resources', { headers: authHeaders() });
    if (!res.ok) throw new Error('not ok');
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      list.innerHTML = '<p class="tag">No resources yet.</p>';
      return;
    }
    list.innerHTML = items.map(item => `<div style="margin-top:8px;"><a class="btn secondary" href="#resources/${item.id}">${escapeHtml(item.title || item.id)}</a></div>`).join('');
  } catch {
    list.innerHTML = '<p class="tag">Unable to load resources.</p>';
  }
}

async function loadExerciseDetail(slug) {
  const detail = document.getElementById('exercise-detail');
  if (!detail) return;
  detail.innerHTML = '<p class="tag">Loading...</p>';
  try {
    const res = await fetch('/api/relationship/exercises/' + encodeURIComponent(slug), { headers: authHeaders() });
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    detail.innerHTML = '<div class="card"><h3>' + escapeHtml(data.id) + '</h3><pre style="white-space:pre-wrap;">' + escapeHtml(data.content) + '</pre></div>';
  } catch {
    detail.innerHTML = '<p class="tag">Exercise not found.</p>';
  }
}

async function loadResourceDetail(slug) {
  const detail = document.getElementById('resource-detail');
  if (!detail) return;
  detail.innerHTML = '<p class="tag">Loading...</p>';
  try {
    const res = await fetch('/api/relationship/resources/' + encodeURIComponent(slug), { headers: authHeaders() });
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    detail.innerHTML = '<div class="card"><h3>' + escapeHtml(data.id) + '</h3><pre style="white-space:pre-wrap;">' + escapeHtml(data.content) + '</pre></div>';
  } catch {
    detail.innerHTML = '<p class="tag">Resource not found.</p>';
  }
}

async function loadMessages() {
  const thread = document.getElementById('message-thread');
  if (!thread) return;
  thread.innerHTML = '<p class="tag">Loading...</p>';
  try {
    const res = await fetch('/api/relationship/messages/thread/household', { headers: authHeaders() });
    if (!res.ok) throw new Error('not ok');
    const items = await res.json();
    if (!Array.isArray(items) || items.length === 0) {
      thread.innerHTML = '<p class="tag">No messages yet.</p>';
      return;
    }
    thread.innerHTML = items.map(item => `<div style="padding:10px; border:1px solid #1f293a; border-radius:10px; background:#0d1525;"><strong style="color:#ffffff;">${escapeHtml(item.sender || 'Household')}</strong><p style="margin:6px 0 0;">${escapeHtml(item.body || '')}</p></div>`).join('');
  } catch {
    thread.innerHTML = '<p class="tag">Unable to load messages.</p>';
  }
}

async function sendMessage(body) {
  try {
    const res = await fetch('/api/relationship/messages', {
      method: 'POST',
      headers: Object.assign({}, authHeaders(), { 'content-type': 'application/json' }),
      body: JSON.stringify({ threadId: 'household', sender: 'household', body })
    });
    if (!res.ok) throw new Error('send failed');
    const thread = document.getElementById('message-thread');
    const status = document.getElementById('message-status');
    if (!thread) return;
    if (status) status.textContent = '';
    const item = document.createElement('div');
    item.style.cssText = 'padding:10px; border:1px solid #1f293a; border-radius:10px; background:#0d1525;';
    item.innerHTML = '<strong style="color:#ffffff;">Household</strong><p style="margin:6px 0 0;">' + escapeHtml(body) + '</p>';
    thread.appendChild(item);
    thread.scrollTop = thread.scrollHeight;
  } catch {
    const status = document.getElementById('message-status');
    if (status) status.textContent = 'Message send failed.';
  }
}

async function saveConsent(e) {
  e.preventDefault();
  const status = document.getElementById('consent-status');
  status.style.display = 'none';
  const purpose = String(document.getElementById('purpose').value || '').trim();
  const granted = document.getElementById('granted').checked;
  const scope = String(document.getElementById('scope').value || '').trim();
  const retentionRaw = String(document.getElementById('retention').value || '').trim();
  if (!purpose) {
    status.style.color = 'var(--danger)';
    status.textContent = 'Purpose is required.';
    status.style.display = 'block';
    return;
  }
  try {
    const res = await fetch('/api/relationship/consent', {
      method: 'POST',
      headers: Object.assign({}, authHeaders(), { 'content-type': 'application/json' }),
      body: JSON.stringify({ profileId: session?.profileId || 'local', purpose, granted, scope, retentionDays: retentionRaw ? Number(retentionRaw) : undefined })
    });
    if (!res.ok) throw new Error('save failed');
    status.style.color = 'var(--success)';
    status.textContent = 'Consent saved.';
    status.style.display = 'block';
  } catch {
    status.style.color = 'var(--danger)';
    status.textContent = 'Save failed.';
    status.style.display = 'block';
  }
}

function renderPage(page, slug) {
  document.querySelectorAll('[data-route]').forEach(el => {
    el.style.display = 'none';
    el.innerHTML = routeTemplates[page] || '<div class="card"><h2>' + escapeHtml(page) + '</h2><p>Coming soon.</p></div>';
  });
  const target = document.querySelector('[data-route="' + page + '"]');
  if (!target) return;
  target.style.display = 'block';
  document.querySelectorAll('.sidebar nav a').forEach(a => a.classList.toggle('active', a.dataset.page === page));
  try { localStorage.setItem('relationship-app:last-page', page); } catch {}

  if (page === 'exercises') {
    if (slug) loadExerciseDetail(slug); else loadExercises();
  } else if (page === 'resources') {
    if (slug) loadResourceDetail(slug); else loadResources();
  } else if (page === 'messages') {
    loadMessages();
  } else if (page === 'consent') {
    const form = document.getElementById('consent-form');
    if (form) form.addEventListener('submit', saveConsent, { once: false });
  }
}

window.addEventListener('hashchange', () => navigateTo(location.hash));
window.addEventListener('DOMContentLoaded', () => navigateTo(location.hash));

function navigateTo(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const [page, slug] = raw.split('/');
  if (!page) return;
  renderPage(page, slug);
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
}
