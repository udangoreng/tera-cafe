const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { notFound, errorHandler } = require('./middleware/error');

function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render berada di belakang proxy
  app.use(helmet());
  app.use(cors({
    origin(origin, cb) {
      if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
  }));
  app.use(express.json({ limit: '20kb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('tiny')); // log tidak memuat body (tidak ada data pribadi)

  // Batas umum untuk endpoint publik; kritik saran & chat diperketat agar tidak disalahgunakan
  const general = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false, skip: (req) => process.env.NODE_ENV === 'test' || req.path === '/tables/stream' });
  const strict = rateLimit({ windowMs: 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, skip: () => process.env.NODE_ENV === 'test',
    message: { success: false, code: 'RATE_LIMITED', message: 'Terlalu banyak permintaan. Coba lagi sebentar lagi.' } });

  const v1 = express.Router();
  v1.get('/health', (_req, res) => res.json({ success: true, data: { status: 'ok', waktu: new Date().toISOString() } }));
  v1.use(general);
  v1.use(['/feedback', '/chat', '/scores'], (req, res, next) => (req.method === 'POST' ? strict(req, res, next) : next()));
  v1.use('/auth', require('./routes/auth'));
  v1.use('/staff', require('./routes/staff'));
  v1.use('/owner', require('./routes/owner'));
  v1.use('/', require('./routes/public'));
  app.use('/api/v1', v1);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
