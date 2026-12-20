const { Pool } = require('pg');
const config = require('../config');

let pool = null;

function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: config.databaseUrl,
      ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
      // Serverless: satu koneksi per instance agar tidak menghabiskan batas koneksi Neon
      max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 1 : 10),
    });
  }
  return pool;
}

// Dipakai test untuk menyuntikkan pg-mem
function setPool(p) { pool = p; }

async function query(text, params) {
  const res = await getPool().query(text, params);
  return res.rows;
}

async function one(text, params) {
  const rows = await query(text, params);
  return rows[0] || null;
}

module.exports = { query, one, setPool, getPool };
