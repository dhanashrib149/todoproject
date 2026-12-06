// FlowDo front-end: talks to the JSON API in app.js, no page reloads.
const list = document.getElementById('task-list');
const empty = document.getElementById('empty');

async function api(path, opts) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!res.ok && res.status !== 204) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

async function refreshStats() {
  const s = await api('/api/stats');
  document.getElementById('stat-total').textContent = s.total;
  document.getElementById('stat-done').textContent = s.done;
  document.getElementById('stat-pending').textContent = s.pending;
  document.getElementById('stat-overdue').textContent = s.overdue;
  document.getElementById('stat-completion').textContent = s.completion + '%';
}

async function load() {
  const q = new URLSearchParams();
  const search = document.getElementById('search').value.trim();
  const status = document.getElementById('filter-status').value;
  const category = document.getElementById('filter-category').value;
  const priority = document.getElementById('filter-priority').value;
  if (search) q.set('q', search);
  if (status) q.set('status', status);
  if (category) q.set('category', category);
  if (priority) q.set('priority', priority);
  const tasks = await api('/api/tasks?' + q.toString());
  const today = new Date().toISOString().slice(0, 10);
  empty.hidden = tasks.length > 0;
  list.innerHTML = tasks.map(t => {
    const overdue = !t.done && t.dueDate && t.dueDate < today;
    return `<li class="task ${t.done ? 'done' : ''}" data-id="${t.id}">
      <button class="check" data-action="toggle" title="Mark done">${t.done ? '✓' : ''}</button>
      <div class="body">
        <div class="title">${esc(t.title)}</div>
        <div class="meta">
          <span class="badge ${t.priority}">${t.priority}</span>
          <span class="badge cat">${esc(t.category)}</span>
          ${t.dueDate ? `<span>📅 ${t.dueDate}</span> ` : ''}
          ${overdue ? '<span class="badge overdue">Overdue</span>' : ''}
        </div>
      </div>
      <span class="xp">+${t.xp} XP</span>
      <button class="icon-btn" data-action="edit" title="Edit">✎</button>
      <button class="icon-btn" data-action="delete" title="Delete">✘</button>
    </li>`;
  }).join('');
  await refreshStats();
}

list.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const li = e.target.closest('.task');
  const id = li.dataset.id;
  const action = btn.dataset.action;
  if (action === 'toggle') { await api(`/api/tasks/${id}/toggle`, { method: 'PATCH' }); }
  if (action === 'delete') { if (confirm('Delete this mission?')) await api(`/api/tasks/${id}`, { method: 'DELETE' }); }
  if (action === 'edit') {
    const title = prompt('Edit mission:', li.querySelector('.title').textContent);
    if (title) await api(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify({ title }) });
  }
  await load();
});

document.getElementById('add-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  if (!title) return;
  await api('/api/tasks', { method: 'POST', body: JSON.stringify({
    title,
    category: document.getElementById('category').value,
    priority: document.getElementById('priority').value,
    dueDate: document.getElementById('dueDate').value || null,
  }) });
  e.target.reset();
  document.getElementById('title').focus();
  await load();
});

['search', 'filter-status', 'filter-category', 'filter-priority'].forEach(id =>
  document.getElementById(id).addEventListener('input', load));

load();
