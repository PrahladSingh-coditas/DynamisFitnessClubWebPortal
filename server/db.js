import pg from 'pg';

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on('error', (err) => console.error('Postgres connection error', err.message));

export const query = (text, params) => pool.query(text, params);
