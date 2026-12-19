const db = require('./index');
const statements = require('./schema');
const { seed } = require('./seed');

async function migrate() {
  for (const sql of statements) await db.query(sql);
  await seed();
}

module.exports = { migrate };
