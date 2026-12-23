import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';

const scryptAsync = promisify(scrypt);
const COOKIE = 'dfc_session';
const DAYS = 7;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(actual, Buffer.from(key, 'hex'));
}

// Only the hash of a session token is stored, so a database leak does not leak sessions.
const digest = (token) => createHash('sha256').update(token).digest('hex');

const readToken = (req) =>
  req.headers.cookie
    ?.split(';')
    .map((c) => c.trim().split('='))
    .find(([name]) => name === COOKIE)?.[1];

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: Boolean(process.env.LAB_URL),
  path: '/',
});

export async function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  await query('DELETE FROM sessions WHERE expires_at < now()');
  await query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [digest(token), userId, DAYS],
  );
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: DAYS * 864e5 });
}

export async function endSession(req, res) {
  const token = readToken(req);
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [digest(token)]);
  res.clearCookie(COOKIE, cookieOptions());
}

export async function loadUser(req, _res, next) {
  const token = readToken(req);
  if (token) {
    const { rows } = await query(
      `SELECT u.id, u.name, u.email, u.is_admin, to_char(u.dob, 'YYYY-MM-DD') AS dob
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [digest(token)],
    );
    req.user = rows[0];
  }
  next();
}

export const requireUser = (req, res, next) =>
  req.user ? next() : res.status(401).json({ error: 'Please sign in first.' });

export const requireAdmin = (req, res, next) =>
  req.user?.is_admin ? next() : res.status(403).json({ error: 'Staff only.' });

// Slows down password guessing. Behind the lab's tunnel the visitor's address is in a header.
export function rateLimit({ max, windowMs }) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const key = req.headers['cf-connecting-ip'] || req.ip;
    const count = (hits.get(key) || 0) + 1;
    hits.set(key, count);
    if (count > max) return res.status(429).json({ error: 'Too many attempts. Try again later.' });
    next();
  };
}
