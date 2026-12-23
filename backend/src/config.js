require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET wajib diisi di produksi');
}

module.exports = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL === 'true',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',').map((s) => s.trim()).filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  ai: {
    url: (process.env.AI_SERVICE_URL || '').replace(/\/$/, ''),
    key: process.env.AI_SERVICE_KEY || process.env.SERVICE_API_KEY || '',
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 8000,
  },
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    botSecret: process.env.TELEGRAM_BOT_SECRET || '',
  },

  // Aturan bisnis dari wawancara owner (lihat Project Plan, bagian B & D)
  rules: {
    toleranceMin: 10,   // toleransi keterlambatan saat giliran tiba
    openHour: 10,
    closeHour: 24,
    nightStartHour: 18, // mulai jam ini = tarif malam
    maxDurationHours: 4,
    maxBookingDaysAhead: 30,
    stampHoursForFree: 10,
    tzOffsetHours: 7,   // WIB (Magetan)
    defaultAvgPlayMin: 60,
  },
};
