const request = require('supertest');
const assert = require('assert');
const app = require('../app');

describe('FlowDo API', () => {
  let id;

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'ok');
  });

  it('GET /api/stats returns counts', async () => {
    const res = await request(app).get('/api/stats');
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.body.total === 'number');
    assert.ok(typeof res.body.xp === 'number');
  });

  it('POST /api/tasks creates a task with XP', async () => {
    const res = await request(app).post('/api/tasks')
      .send({ title: 'Test mission', category: 'AWS Study', priority: 'High', dueDate: '2026-12-31' });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.title, 'Test mission');
    assert.strictEqual(res.body.xp, 30);
    id = res.body.id;
  });

  it('POST /api/tasks rejects an empty title', async () => {
    const res = await request(app).post('/api/tasks').send({ title: '   ' });
    assert.strictEqual(res.status, 400);
  });

  it('PATCH /api/tasks/:id/toggle marks it done', async () => {
    const res = await request(app).patch(`/api/tasks/${id}/toggle`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.done, true);
  });

  it('PUT /api/tasks/:id edits the title', async () => {
    const res = await request(app).put(`/api/tasks/${id}`).send({ title: 'Test mission (edited)' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.title, 'Test mission (edited)');
  });

  it('GET /api/tasks?q= filters by search', async () => {
    const res = await request(app).get('/api/tasks?q=edited');
    assert.strictEqual(res.status, 200);
    assert.ok(res.body.some(t => t.id === id));
  });

  it('DELETE /api/tasks/:id removes it', async () => {
    const res = await request(app).delete(`/api/tasks/${id}`);
    assert.strictEqual(res.status, 204);
    const after = await request(app).get('/api/tasks');
    assert.ok(!after.body.some(t => t.id === id));
  });

  it('GET /todo renders the page', async () => {
    const res = await request(app).get('/todo');
    assert.strictEqual(res.status, 200);
    assert.ok(res.text.includes('FlowDo'));
  });
});
