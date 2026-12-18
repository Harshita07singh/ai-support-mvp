const request = require('supertest');
const app = require('../app');

test('admin routes reject anonymous requests', async () => {
  for (const path of ['/api/policies', '/api/escalations', '/api/conversations'])
    expect((await request(app).get(path)).status).toBe(401);
});
test('login validates input', async () => {
  expect((await request(app).post('/api/auth/login').send({})).status).toBe(400);
});
