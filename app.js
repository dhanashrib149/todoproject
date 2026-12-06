// FlowDo — gamified Todo / mission tracker
// Based on: node-todo-cicd (Express + EJS, port 8000, in-memory list)
// Upgraded: priorities, categories, due dates, XP / levels, search &
// filters, JSON-file persistence, a real JSON API, /health for the ALB,
// and tests that actually hit the API.
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const store = require('./lib/store');

const app = express();
const port = process.env.PORT || 8000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

let tasks = store.load();

// --- helpers ---------------------------------------------------------------
function clean(str) {
  return String(str || '').trim().slice(0, 200);
}
function find(id) { return tasks.find(t => t.id === id); }

// --- pages -----------------------------------------------------------------
app.get('/', (req, res) => res.redirect('/todo'));
app.get('/todo', (req, res) => {
  res.render('index', { tasks, stats: store.stats(tasks), categories: store.CATEGORIES });
});

// --- health (used by the ALB / ECS health check) ---------------------------
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime(), tasks: tasks.length }));

// --- API -------------------------------------------------------------------
app.get('/api/tasks', (req, res) => {
  let out = [...tasks];
  const { q, status, category, priority } = req.query;
  if (q) out = out.filter(t => t.title.toLowerCase().includes(q.toLowerCase()));
  if (status === 'done') out = out.filter(t => t.done);
  if (status === 'pending') out = out.filter(t => !t.done);
  if (category) out = out.filter(t => t.category === category);
  if (priority) out = out.filter(t => t.priority === priority);
  res.json(out);
});

app.get('/api/stats', (req, res) => res.json(store.stats(tasks)));

app.post('/api/tasks', (req, res) => {
  const title = clean(req.body.title);
  if (!title) return res.status(400).json({ error: 'title is required' });
  const priority = ['High', 'Medium', 'Low'].includes(req.body.priority) ? req.body.priority : 'Medium';
  const category = store.CATEGORIES.includes(req.body.category) ? req.body.category : 'Personal';
  const task = {
    id: crypto.randomUUID(),
    title,
    category,
    priority,
    dueDate: req.body.dueDate || null,
    done: false,
    xp: store.POINTS[priority],
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  tasks.push(task);
  store.save(tasks);
  res.status(201).json(task);
});

app.patch('/api/tasks/:id/toggle', (req, res) => {
  const task = find(req.params.id);
  if (!task) return res.status(404).json({ error: 'task not found' });
  task.done = !task.done;
  task.completedAt = task.done ? new Date().toISOString() : null;
  store.save(tasks);
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const task = find(req.params.id);
  if (!task) return res.status(404).json({ error: 'task not found' });
  const title = clean(req.body.title);
  if (title) task.title = title;
  if (store.CATEGORIES.includes(req.body.category)) task.category = req.body.category;
  if (['High', 'Medium', 'Low'].includes(req.body.priority)) {
    task.priority = req.body.priority;
    task.xp = store.POINTS[req.body.priority];
  }
  if ('dueDate' in req.body) task.dueDate = req.body.dueDate || null;
  store.save(tasks);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const before = tasks.length;
  tasks = tasks.filter(t => t.id !== req.params.id);
  if (tasks.length === before) return res.status(404).json({ error: 'task not found' });
  store.save(tasks);
  res.status(204).send();
});

// Backwards-compatible form routes from the original app
app.post('/todo/add/', (req, res) => {
  const title = clean(req.body.newtodo);
  if (title) {
    tasks.push({ id: crypto.randomUUID(), title, category: 'Personal', priority: 'Medium', dueDate: null, done: false, xp: 20, createdAt: new Date().toISOString(), completedAt: null });
    store.save(tasks);
  }
  res.redirect('/todo');
});

app.use((req, res) => res.redirect('/todo'));

if (require.main === module) {
  app.listen(port, '0.0.0.0', () => console.log(`FlowDo running on http://0.0.0.0:${port}`));
}
module.exports = app;
