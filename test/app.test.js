import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { buildPlan } from '../server/plan.js';
import { adultDob, ageFrom } from '../server/validate.js';

describe('rules', () => {
  it('turns away under-18s and impossible dates', () => {
    assert.throws(() => adultDob(`${new Date().getFullYear() - 10}-01-01`), /18/);
    assert.throws(() => adultDob('2000-02-30'), /date of birth/);
    assert.equal(ageFrom('2000-06-15', new Date('2018-06-14')), 17);
    assert.equal(ageFrom('2000-06-15', new Date('2018-06-15')), 18);
  });

  it('gives no workout when medical clearance is needed', () => {
    const plan = buildPlan({ goal: 'strength', level: 'beginner', days: 3, age: 30, needsClearance: true });
    assert.equal(plan.sessions.length, 0);
  });

  it('limits beginner days and skips intervals over 60', () => {
    assert.equal(buildPlan({ goal: 'general', level: 'beginner', days: 6, age: 30 }).sessions.length, 3);
    const older = buildPlan({ goal: 'weight_loss', level: 'intermediate', days: 4, age: 65 });
    assert.ok(!older.sessions.some((s) => s.title === 'Intervals'));
  });
});

// Needs a database: set DATABASE_URL and run `npm run migrate` first.
describe('api', { skip: !process.env.DATABASE_URL }, () => {
  let server, base, pool, cookie;
  const mail = `test-${Date.now()}@example.com`;
  const call = async (path, method = 'GET', body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) },
      body: body && JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json() };
  };

  before(async () => {
    const { createApp } = await import('../server/app.js');
    ({ pool } = await import('../server/db.js'));
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    server.close();
    await pool.end();
  });

  it('protects private routes', async () => {
    assert.equal((await call('/api/profile')).status, 401);
    assert.equal((await call('/api/admin/registrations')).status, 403);
  });

  it('runs a member from sign-up to account deletion', async () => {
    const user = { name: 'Test Member', email: mail, password: 'long-password', dob: '1995-05-05' };
    assert.equal((await call('/api/auth/register', 'POST', user)).status, 201);
    assert.equal((await call('/api/admin/registrations')).status, 403);

    const saved = await call('/api/profile', 'PUT', { goal: 'general', level: 'beginner', days: 3, consent: true });
    assert.equal(saved.data.plan.sessions.length, 3);

    const [event] = (await call('/api/events')).data.events;
    assert.equal((await call(`/api/events/${event.id}/register`, 'POST', {})).status, 200);
    assert.ok((await call('/api/events')).data.events.find((e) => e.id === event.id).joined);

    assert.equal((await call('/api/me', 'DELETE', {})).status, 200);
    assert.equal((await call('/api/me')).data.user, null);
  });
});
