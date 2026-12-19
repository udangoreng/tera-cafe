const config = require('./config');
const { createApp } = require('./app');
const { migrate } = require('./db/migrate');
const core = require('./services/core');
const sse = require('./services/sse');

async function main() {
  if (!config.databaseUrl) throw new Error('DATABASE_URL belum diisi (lihat .env.example)');
  await migrate();
  const app = createApp();
  const server = app.listen(config.port, () => console.log(`Tera Cafe API berjalan di :${config.port}/api/v1`));

  // Lewati giliran yang melebihi toleransi 10 menit
  setInterval(() => core.expireOverdue().catch((e) => console.error('[expire]', e.message)), 30 * 1000);
  setInterval(sse.heartbeat, 25 * 1000);

  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((e) => { console.error(e); process.exit(1); });
