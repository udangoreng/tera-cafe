const { migrate } = require('../src/db/migrate');
migrate()
  .then(() => { console.log('Migrasi & seed selesai'); process.exit(0); })
  .catch((e) => { console.error(e); process.exit(1); });
