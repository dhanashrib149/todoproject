// Simple JSON-file store.
// Tasks survive a container restart when /data is mounted as a volume.
// On ECS Fargate the filesystem is ephemeral by default, so this is a
// demo-grade store — swap it for DynamoDB (see README) for real persistence.
const fs = require('fs');
const path = require('path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'tasks.json');

const POINTS = { High: 30, Medium: 20, Low: 10 };
const CATEGORIES = ['Work', 'AWS Study', 'Personal', 'Health'];

function seed() {
  const now = Date.now();
  return [
    { id: 'seed-1', title: 'Finish ECS + ECR deploy notes', category: 'AWS Study', priority: 'High', dueDate: new Date(now + 86400000).toISOString().slice(0, 10), done: false, xp: 30, createdAt: new Date(now - 86400000).toISOString(), completedAt: null },
    { id: 'seed-2', title: 'Revise S3 + VPC for Solutions Architect', category: 'AWS Study', priority: 'Medium', dueDate: new Date(now + 2 * 86400000).toISOString().slice(0, 10), done: false, xp: 20, createdAt: new Date(now - 43200000).toISOString(), completedAt: null },
    { id: 'seed-3', title: 'Push FlowDo image to ECR', category: 'Work', priority: 'High', dueDate: new Date(now + 86400000).toISOString().slice(0, 10), done: true, xp: 30, createdAt: new Date(now - 172800000).toISOString(), completedAt: new Date(now - 3600000).toISOString() },
  ];
}

function load() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) { console.warn('Could not read tasks file, using seed data:', e.message); }
  const s = seed();
  save(s);
  return s;
}

function save(tasks) {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
  } catch (e) { console.warn('Could not save tasks file:', e.message); }
}

function stats(tasks) {
  const total = tasks.length;
  const done = tasks.filter(t => t.done).length;
  const pending = total - done;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = tasks.filter(t => !t.done && t.dueDate && t.dueDate < today).length;
  const xp = tasks.filter(t => t.done).reduce((sum, t) => sum + (t.xp || POINTS[t.priority] || 10), 0);
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const nextLevelXp = level * level * 100;
  const completion = total ? Math.round((done / total) * 100) : 0;
  return { total, done, pending, overdue, xp, level, nextLevelXp, completion };
}

module.exports = { load, save, stats, POINTS, CATEGORIES, DATA_FILE };
