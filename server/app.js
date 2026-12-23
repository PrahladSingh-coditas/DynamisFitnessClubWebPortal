import express from 'express';
import helmet from 'helmet';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  endSession, hashPassword, loadUser, rateLimit, requireAdmin, requireUser, startSession, verifyPassword,
} from './auth.js';
import { pool, query } from './db.js';
import { buildPlan, GOALS, LEVELS } from './plan.js';
import { adultDob, ageFrom, BadRequest, email, int, oneOf, text } from './validate.js';

export const EVENT_TYPES = ['Nutrition workshop', 'Nutrition stall', 'Boot camp', 'Health camp'];

const publicUser = (u) => u && { name: u.name, email: u.email, isAdmin: u.is_admin };

const id = (value) => int(value, 'Id', 1, 2147483647);

export function createApp() {
  const app = express();
  app.use(
    helmet({
      // Local development runs over plain http.
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: process.env.LAB_URL ? [] : null } },
    }),
  );

  app.get('/health', async (_req, res) => {
    await query('SELECT 1');
    res.json({ ok: true });
  });

  const api = express.Router();
  api.use(express.json({ limit: '10kb' }));
  // Browsers cannot send JSON across sites without permission, which blocks forged requests.
  api.use((req, res, next) =>
    req.method === 'GET' || req.is('application/json')
      ? next()
      : res.status(415).json({ error: 'Send JSON.' }),
  );
  api.use(loadUser);

  const authLimit = rateLimit({ max: 20, windowMs: 15 * 60 * 1000 });

  api.post('/auth/register', authLimit, async (req, res) => {
    const body = req.body ?? {};
    const name = text(body.name, 'Name', { min: 2, max: 80 });
    const mail = email(body.email);
    const password = text(body.password, 'Password', { min: 8, max: 128 });
    const dob = adultDob(body.dob);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, dob) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING id, name, email, is_admin`,
      [name, mail, await hashPassword(password), dob],
    );
    if (!rows[0]) throw new BadRequest('That email is already registered. Sign in instead.');
    await startSession(res, rows[0].id);
    res.status(201).json({ user: publicUser(rows[0]) });
  });

  api.post('/auth/login', authLimit, async (req, res) => {
    const mail = email(req.body?.email);
    const password = text(req.body?.password, 'Password', { max: 128 });
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [mail]);
    if (!rows[0] || !(await verifyPassword(password, rows[0].password_hash))) {
      return res.status(401).json({ error: 'Email or password is wrong.' });
    }
    await startSession(res, rows[0].id);
    res.json({ user: publicUser(rows[0]) });
  });

  api.post('/auth/logout', async (req, res) => {
    await endSession(req, res);
    res.json({ ok: true });
  });

  api.get('/me', (req, res) => res.json({ user: publicUser(req.user) ?? null }));

  api.delete('/me', requireUser, async (req, res) => {
    await query('DELETE FROM users WHERE id = $1', [req.user.id]);
    await endSession(req, res);
    res.json({ ok: true });
  });

  const planFor = (user, p) =>
    buildPlan({
      goal: p.goal,
      level: p.level,
      days: p.days,
      age: ageFrom(user.dob),
      needsClearance: p.needs_clearance,
    });

  api.get('/profile', requireUser, async (req, res) => {
    const { rows } = await query(
      'SELECT goal, level, days, needs_clearance FROM profiles WHERE user_id = $1',
      [req.user.id],
    );
    const profile = rows[0] ?? null;
    res.json({ profile, plan: profile && planFor(req.user, profile) });
  });

  api.put('/profile', requireUser, async (req, res) => {
    const body = req.body ?? {};
    const goal = oneOf(body.goal, 'goal', Object.keys(GOALS));
    const level = oneOf(body.level, 'level', LEVELS);
    const days = int(body.days, 'Days per week', 1, 6);
    if (body.consent !== true) throw new BadRequest('Please agree to us storing these answers.');
    // Only a yes/no is stored, never the condition itself.
    const profile = { goal, level, days, needs_clearance: body.needsClearance === true };
    await query(
      `INSERT INTO profiles (user_id, goal, level, days, needs_clearance) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET goal = $2, level = $3, days = $4, needs_clearance = $5`,
      [req.user.id, goal, level, days, profile.needs_clearance],
    );
    res.json({ profile, plan: planFor(req.user, profile) });
  });

  api.get('/events', async (req, res) => {
    const { rows } = await query(
      `SELECT e.id, e.title, e.type, e.description, e.starts_at, e.capacity,
              count(r.user_id)::int AS booked,
              COALESCE(bool_or(r.user_id = $1), false) AS joined
       FROM events e LEFT JOIN registrations r ON r.event_id = e.id
       WHERE e.starts_at > now()
       GROUP BY e.id ORDER BY e.starts_at`,
      [req.user?.id ?? null],
    );
    res.json({ events: rows });
  });

  api.post('/events/:id/register', requireUser, async (req, res) => {
    const eventId = id(req.params.id);
    // FOR UPDATE makes concurrent bookings queue, so an event cannot be overbooked.
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'SELECT capacity FROM events WHERE id = $1 AND starts_at > now() FOR UPDATE',
        [eventId],
      );
      if (!rows[0]) throw new BadRequest('That event is not open for booking.');
      const taken = await client.query(
        'SELECT count(*)::int AS n FROM registrations WHERE event_id = $1 AND user_id <> $2',
        [eventId, req.user.id],
      );
      if (taken.rows[0].n >= rows[0].capacity) throw new BadRequest('Sorry, this event is full.');
      await client.query(
        'INSERT INTO registrations (event_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [eventId, req.user.id],
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    res.json({ ok: true });
  });

  api.delete('/events/:id/register', requireUser, async (req, res) => {
    await query('DELETE FROM registrations WHERE event_id = $1 AND user_id = $2', [
      id(req.params.id),
      req.user.id,
    ]);
    res.json({ ok: true });
  });

  api.post('/admin/events', requireAdmin, async (req, res) => {
    const body = req.body ?? {};
    const title = text(body.title, 'Title', { min: 3 });
    const type = oneOf(body.type, 'event type', EVENT_TYPES);
    const description = text(body.description, 'Description', { min: 3, max: 500 });
    const startsAt = new Date(body.startsAt);
    if (!(startsAt > new Date())) throw new BadRequest('Pick a date in the future.');
    const capacity = int(body.capacity, 'Capacity', 1, 1000);
    await query(
      'INSERT INTO events (title, type, description, starts_at, capacity) VALUES ($1, $2, $3, $4, $5)',
      [title, type, description, startsAt, capacity],
    );
    res.status(201).json({ ok: true });
  });

  api.delete('/admin/events/:id', requireAdmin, async (req, res) => {
    await query('DELETE FROM events WHERE id = $1', [id(req.params.id)]);
    res.json({ ok: true });
  });

  // Names and emails only. Health answers are never shown to staff here.
  api.get('/admin/registrations', requireAdmin, async (_req, res) => {
    const { rows } = await query(
      `SELECT e.id AS event_id, e.title, e.starts_at, u.name, u.email
       FROM registrations r JOIN events e ON e.id = r.event_id JOIN users u ON u.id = r.user_id
       ORDER BY e.starts_at, u.name`,
    );
    res.json({ registrations: rows });
  });

  api.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use('/api', api);

  const dist = fileURLToPath(new URL('../dist/', import.meta.url));
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (_req, res) => res.sendFile('index.html', { root: dist }));
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Something went wrong.' : err.message });
  });

  return app;
}
