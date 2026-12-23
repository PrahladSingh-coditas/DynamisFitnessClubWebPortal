// Runs on every deploy (the lab's release step), so everything here is safe to repeat.
import { hashPassword } from './auth.js';
import { pool, query } from './db.js';

await query(`
  CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    dob date NOT NULL,
    is_admin boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  );
  CREATE TABLE IF NOT EXISTS profiles (
    user_id int PRIMARY KEY REFERENCES users ON DELETE CASCADE,
    goal text NOT NULL,
    level text NOT NULL,
    days int NOT NULL,
    needs_clearance boolean NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    id serial PRIMARY KEY,
    title text NOT NULL,
    type text NOT NULL,
    description text NOT NULL,
    starts_at timestamptz NOT NULL,
    capacity int NOT NULL
  );
  CREATE TABLE IF NOT EXISTS registrations (
    event_id int NOT NULL REFERENCES events ON DELETE CASCADE,
    user_id int NOT NULL REFERENCES users ON DELETE CASCADE,
    PRIMARY KEY (event_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS seeds (name text PRIMARY KEY);
`);

// Example events, added once so the site is not empty. Staff can delete them.
const seeded = await query("INSERT INTO seeds VALUES ('sample-events') ON CONFLICT DO NOTHING");
if (seeded.rowCount) {
  await query(`
    INSERT INTO events (title, type, description, starts_at, capacity) VALUES
    ('Sample: Eating for energy', 'Nutrition workshop', 'Balanced plates, protein and hydration.', now() + interval '10 days', 30),
    ('Sample: Weekend boot camp', 'Boot camp', 'Outdoor circuits for every level.', now() + interval '17 days', 25),
    ('Sample: Preventive health camp', 'Health camp', 'Blood pressure, BMI and blood sugar screening.', now() + interval '24 days', 50)
  `);
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, dob, is_admin)
     VALUES ('Club Admin', $1, $2, '1990-01-01', true)
     ON CONFLICT (email) DO UPDATE SET password_hash = $2, is_admin = true
     RETURNING id`,
    [ADMIN_EMAIL.trim().toLowerCase(), await hashPassword(ADMIN_PASSWORD)],
  );
  // Sign out anyone who was already using this account.
  await query('DELETE FROM sessions WHERE user_id = $1', [rows[0].id]);
}

console.log('Database is ready.');
await pool.end();
