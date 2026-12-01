require('dotenv').config();
const { Pool, types } = require('pg');
types.setTypeParser(1082, (v) => v); // return DATE columns as 'YYYY-MM-DD' strings

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' || /neon\.tech/.test(process.env.DATABASE_URL)
    ? { rejectUnauthorized: false }
    : false,
});

// Run fn(client) inside a transaction; commits on success, rolls back on error.
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, query: (t, p) => pool.query(t, p), withTransaction };
