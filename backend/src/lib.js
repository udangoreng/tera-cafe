const config = require('./config');

class AppError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code || 'ERROR';
    this.details = details;
  }
}

const OFFSET_MS = config.rules.tzOffsetHours * 3600 * 1000;

// Pecah waktu ke komponen WIB
function wib(date = new Date()) {
  const d = new Date(date.getTime() + OFFSET_MS);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    weekday: d.getUTCDay(), // 0 = Minggu
  };
}

// Senin dari minggu yang memuat tanggal tsb (papan skor reset tiap minggu)
function weekStart(date = new Date()) {
  const { date: ymd, weekday } = wib(date);
  const [y, m, d] = ymd.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d));
  base.setUTCDate(base.getUTCDate() - ((weekday + 6) % 7));
  return base.toISOString().slice(0, 10);
}

function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const base = new Date(Date.UTC(y, m - 1, d + n));
  return base.toISOString().slice(0, 10);
}

const pad2 = (n) => String(n).padStart(2, '0');
const hhmm = (date) => { const w = wib(date); return `${pad2(w.hour)}.${pad2(w.minute)}`; };

// Mutex sederhana: menserialkan operasi antrean/meja pada satu instance server
let chain = Promise.resolve();
function withLock(fn) {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

const asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { AppError, wib, weekStart, addDays, hhmm, pad2, withLock, asyncH };
