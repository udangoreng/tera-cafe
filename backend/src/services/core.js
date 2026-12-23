const db = require('../db');
const config = require('../config');
const { AppError, wib, hhmm, withLock } = require('../lib');
const sse = require('./sse');
const telegram = require('./telegram');

const { toleranceMin, defaultAvgPlayMin } = config.rules;
const MIN = 60000;

/* ---------------- Meja ---------------- */
function tableView(t) {
  let info = 'Siap untuk booking';
  if (t.status === 'terpakai') info = t.est_finish ? `Sesi diperkirakan selesai ${hhmm(new Date(t.est_finish))}` : 'Sedang digunakan';
  if (t.status === 'antrean') info = 'Sedang dipegang untuk antrean';
  return {
    id: t.id, nama: t.name, status: t.status, siang: t.rate_day, malam: t.rate_night, info,
    estimasiSelesai: t.est_finish ? new Date(t.est_finish).toISOString() : null,
    diperbarui: new Date(t.updated_at).toISOString(),
  };
}

const listTables = async () => (await db.query('SELECT * FROM billiard_tables ORDER BY id')).map(tableView);

async function emitTables() {
  sse.broadcast('tables', await listTables());
}

async function avgPlayMinutes() {
  const rows = await db.query('SELECT started_at, ended_at FROM usage_logs WHERE ended_at IS NOT NULL');
  if (!rows.length) return defaultAvgPlayMin;
  const total = rows.reduce((s, r) => s + (new Date(r.ended_at) - new Date(r.started_at)) / MIN, 0);
  return Math.min(240, Math.max(20, Math.round(total / rows.length)));
}

/* ---------------- Antrean ---------------- */
async function notify(entry, text) {
  if (entry && entry.telegram_chat_id) await telegram.send(entry.telegram_chat_id, text);
}

// Panggil antrean berikutnya untuk meja yang baru kosong. Meja ditahan (status 'antrean') selama toleransi.
async function callNext(tableId) {
  const table = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [tableId]);
  if (!table || table.status !== 'kosong') return null;
  const next = await db.one(
    `SELECT * FROM queue_entries WHERE status='menunggu' AND (pref_table_id IS NULL OR pref_table_id=$1)
     ORDER BY id LIMIT 1`, [tableId]);
  if (!next) return null;
  const expires = new Date(Date.now() + toleranceMin * MIN);
  await db.query(
    `UPDATE queue_entries SET status='dipanggil', held_table_id=$1, called_at=now(), expires_at=$2 WHERE id=$3`,
    [tableId, expires, next.id]);
  await db.query(`UPDATE billiard_tables SET status='antrean', est_finish=NULL, updated_at=now() WHERE id=$1`, [tableId]);
  await notify(next, `Giliranmu tiba (${next.code})! ${table.name} siap. Datang ke kasir maksimal ${toleranceMin} menit, jika terlambat giliran diberikan ke antrean berikutnya.`);
  // Antrean berikutnya diberi tahu bahwa gilirannya mendekat
  const after = await db.one(`SELECT * FROM queue_entries WHERE status='menunggu' ORDER BY id LIMIT 1`);
  if (after && !after.notified_near) {
    await db.query('UPDATE queue_entries SET notified_near=true WHERE id=$1', [after.id]);
    await notify(after, `Giliranmu (${after.code}) hampir tiba. Siap-siap ke kasir ya.`);
  }
  return next;
}

// Giliran yang melewati toleransi 10 menit dilewati; meja dilepas dan dipanggil ke antrean berikutnya.
async function expireOverdue() {
  return withLock(async () => {
    const overdue = await db.query(`SELECT * FROM queue_entries WHERE status='dipanggil' AND expires_at < $1`, [new Date()]);
    for (const e of overdue) {
      await db.query(`UPDATE queue_entries SET status='terlewat', telegram_chat_id=NULL WHERE id=$1`, [e.id]);
      await notify(e, `Giliran ${e.code} dilewati karena melebihi ${toleranceMin} menit.`);
      await db.query(`UPDATE billiard_tables SET status='kosong', updated_at=now() WHERE id=$1 AND status='antrean'`, [e.held_table_id]);
      await callNext(e.held_table_id);
    }
    if (overdue.length) await emitTables();
    return overdue.length;
  });
}

// Estimasi: tiap meja menjadi "slot" bebas pada waktu tertentu; antrean mengisi slot paling awal berurutan.
async function computeQueueState() {
  const [tables, waiting, called, avg] = await Promise.all([
    db.query('SELECT * FROM billiard_tables ORDER BY id'),
    db.query(`SELECT * FROM queue_entries WHERE status='menunggu' ORDER BY id`),
    db.query(`SELECT * FROM queue_entries WHERE status='dipanggil'`),
    avgPlayMinutes(),
  ]);
  const now = Date.now();
  const slots = tables.map((t) => {
    if (t.status === 'kosong') return now;
    if (t.status === 'antrean') {
      const holder = called.find((c) => c.held_table_id === t.id);
      return holder ? new Date(holder.expires_at).getTime() + holder.duration * 60 * MIN : now;
    }
    return t.est_finish ? Math.max(now, new Date(t.est_finish).getTime()) : now + avg * MIN;
  });
  const estimates = new Map();
  for (const w of waiting) {
    slots.sort((a, b) => a - b);
    estimates.set(w.id, Math.max(0, Math.round((slots[0] - now) / MIN)));
    slots[0] += w.duration * 60 * MIN;
  }
  return { waiting, estimates, nextFree: slots.length ? Math.max(0, Math.round((Math.min(...slots) - now) / MIN)) : 0 };
}

async function entryStatus(code) {
  const entry = await db.one('SELECT * FROM queue_entries WHERE code=$1 ORDER BY id DESC LIMIT 1', [code]);
  if (!entry) throw new AppError(404, 'Kode antrean tidak ditemukan.', 'QUEUE_NOT_FOUND');
  const st = await computeQueueState();
  const idx = st.waiting.findIndex((w) => w.id === entry.id);
  const out = {
    kode: entry.code, nama: entry.nickname, status: entry.status,
    pref: entry.pref_table_id || 'any', durasi: entry.duration,
    ahead: null, urutan: null, estimasiMenit: null, batasDatang: null, mejaId: entry.held_table_id,
  };
  if (entry.status === 'menunggu' && idx >= 0) {
    out.ahead = idx; out.urutan = idx + 1; out.estimasiMenit = st.estimates.get(entry.id);
  }
  if (entry.status === 'dipanggil') {
    out.ahead = 0; out.urutan = 1; out.estimasiMenit = 0;
    out.batasDatang = new Date(entry.expires_at).toISOString();
  }
  return out;
}

async function nextQueueCode() {
  const day = wib().date;
  const rows = await db.query('SELECT code, created_at FROM queue_entries');
  const todays = rows.filter((r) => wib(new Date(r.created_at)).date === day).length;
  let n = todays + 1;
  const used = new Set(rows.map((r) => r.code));
  while (used.has(`A${String(n).padStart(3, '0')}`) && n < 100000) n += 1;
  return `A${String(n).padStart(3, '0')}`;
}

function joinQueue({ nama, pref, durasi }) {
  return withLock(async () => {
    const tables = await db.query('SELECT * FROM billiard_tables ORDER BY id');
    if (tables.some((t) => t.status === 'kosong')) {
      throw new AppError(409, 'Masih ada meja kosong. Silakan booking langsung.', 'TABLE_AVAILABLE');
    }
    let prefId = null;
    if (pref !== 'any') {
      if (!tables.some((t) => t.id === Number(pref))) throw new AppError(400, 'Meja pilihan tidak ditemukan.', 'TABLE_NOT_FOUND');
      prefId = Number(pref);
    }
    const dup = await db.one(
      `SELECT code FROM queue_entries WHERE status IN ('menunggu','dipanggil') AND LOWER(nickname)=LOWER($1)`, [nama]);
    if (dup) throw new AppError(409, `Nama ini sudah ada di antrean (${dup.code}).`, 'ALREADY_QUEUED');
    const code = await nextQueueCode();
    await db.query('INSERT INTO queue_entries (code, nickname, pref_table_id, duration) VALUES ($1,$2,$3,$4)', [code, nama, prefId, durasi]);
    return entryStatus(code);
  });
}

function leaveQueue(code) {
  return withLock(async () => {
    const e = await db.one(`SELECT * FROM queue_entries WHERE code=$1 AND status IN ('menunggu','dipanggil') ORDER BY id DESC LIMIT 1`, [code]);
    if (!e) throw new AppError(404, 'Antrean aktif dengan kode ini tidak ditemukan.', 'QUEUE_NOT_FOUND');
    await db.query(`UPDATE queue_entries SET status='dibatalkan', telegram_chat_id=NULL WHERE id=$1`, [e.id]);
    if (e.status === 'dipanggil') {
      await db.query(`UPDATE billiard_tables SET status='kosong', updated_at=now() WHERE id=$1 AND status='antrean'`, [e.held_table_id]);
      await callNext(e.held_table_id);
      await emitTables();
    }
    return { kode: e.code, status: 'dibatalkan' };
  });
}

// Staf: customer yang dipanggil sudah datang -> meja menjadi terpakai
function seatEntry(id) {
  return withLock(async () => {
    const e = await db.one('SELECT * FROM queue_entries WHERE id=$1', [id]);
    if (!e) throw new AppError(404, 'Antrean tidak ditemukan.', 'QUEUE_NOT_FOUND');
    if (e.status !== 'dipanggil') throw new AppError(409, 'Hanya antrean yang sudah dipanggil yang bisa didudukkan.', 'INVALID_STATE');
    await db.query(`UPDATE queue_entries SET status='selesai', telegram_chat_id=NULL WHERE id=$1`, [id]);
    await startSession(e.held_table_id, e.duration * 60, 'antrean');
    await emitTables();
    return { id, status: 'selesai', mejaId: e.held_table_id };
  });
}

function skipEntry(id) {
  return withLock(async () => {
    const e = await db.one('SELECT * FROM queue_entries WHERE id=$1', [id]);
    if (!e) throw new AppError(404, 'Antrean tidak ditemukan.', 'QUEUE_NOT_FOUND');
    if (!['menunggu', 'dipanggil'].includes(e.status)) throw new AppError(409, 'Antrean sudah tidak aktif.', 'INVALID_STATE');
    await db.query(`UPDATE queue_entries SET status='terlewat', telegram_chat_id=NULL WHERE id=$1`, [id]);
    if (e.status === 'dipanggil') {
      await db.query(`UPDATE billiard_tables SET status='kosong', updated_at=now() WHERE id=$1 AND status='antrean'`, [e.held_table_id]);
      await callNext(e.held_table_id);
      await emitTables();
    }
    return { id, status: 'terlewat' };
  });
}

/* ---------------- Status meja oleh staf ---------------- */
async function startSession(tableId, estMinutes, source) {
  const avg = estMinutes || (await avgPlayMinutes());
  const est = new Date(Date.now() + avg * MIN);
  await db.query(`UPDATE billiard_tables SET status='terpakai', est_finish=$1, updated_at=now() WHERE id=$2`, [est, tableId]);
  await db.query('INSERT INTO usage_logs (table_id, started_at, source) VALUES ($1, now(), $2)', [tableId, source]);
}

function setTableStatus(tableId, status, estimasiMenit) {
  return withLock(async () => {
    const t = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [tableId]);
    if (!t) throw new AppError(404, 'Meja tidak ditemukan.', 'TABLE_NOT_FOUND');
    if (t.status === 'antrean') {
      throw new AppError(409, 'Meja sedang ditahan untuk antrean. Dudukkan atau lewati antrean tersebut dulu.', 'TABLE_HELD');
    }
    if (status === 'terpakai') {
      if (t.status === 'terpakai') {
        // staf memperbarui estimasi selesai saja
        const est = new Date(Date.now() + (estimasiMenit || (await avgPlayMinutes())) * MIN);
        await db.query('UPDATE billiard_tables SET est_finish=$1, updated_at=now() WHERE id=$2', [est, tableId]);
      } else {
        await startSession(tableId, estimasiMenit, 'staff');
      }
    } else if (t.status === 'terpakai') {
      await db.query('UPDATE usage_logs SET ended_at=now() WHERE table_id=$1 AND ended_at IS NULL', [tableId]);
      await db.query(`UPDATE billiard_tables SET status='kosong', est_finish=NULL, updated_at=now() WHERE id=$1`, [tableId]);
      await db.query(`UPDATE table_requests SET status='ditangani', handled_at=now() WHERE table_id=$1 AND type='selesai_main' AND status='baru'`, [tableId]);
      await callNext(tableId);
    }
    await emitTables();
    return tableView(await db.one('SELECT * FROM billiard_tables WHERE id=$1', [tableId]));
  });
}

/* ---------------- Booking (dipakai halaman customer & admin) ---------------- */
const bookingView = (b, name) => ({
  id: b.id, kode: b.code, nama: b.nickname, meja: name, mejaId: b.table_id, tanggal: b.play_date,
  mulai: b.start_hour, selesai: b.start_hour + b.duration, durasi: b.duration, total: b.total, status: b.status,
});

// Validasi slot (jam tutup, jam lewat, meja sedang dipakai, bentrok). excludeId = booking yang sedang dijadwal ulang.
async function checkSlot(t, { tanggal, mulai, durasi }, excludeId = null) {
  const { closeHour } = config.rules;
  const end = mulai + durasi;
  if (end > closeHour) throw new AppError(400, `Sesi melewati jam tutup (${closeHour % 24}.00). Kurangi durasi atau pilih jam lebih awal.`, 'PAST_CLOSING');
  const now = wib();
  if (tanggal === now.date && mulai < now.hour) throw new AppError(400, 'Jam mulai sudah lewat.', 'PAST_TIME');
  if (tanggal === now.date && t.status !== 'kosong' && mulai <= now.hour) {
    throw new AppError(409, `${t.name} sedang tidak kosong. Pilih meja lain atau jam berikutnya.`, 'TABLE_UNAVAILABLE');
  }
  const clash = (await db.query(`SELECT * FROM bookings WHERE table_id=$1 AND play_date=$2 AND status='aktif'`, [t.id, tanggal]))
    .some((b) => b.id !== excludeId && mulai < b.start_hour + b.duration && b.start_hour < end);
  if (clash) throw new AppError(409, `${t.name} sudah dibooking pada jam tersebut.`, 'BOOKING_CONFLICT');
  return end;
}

const rateFor = (t, mulai) => (mulai >= config.rules.nightStartHour ? t.rate_night : t.rate_day);

function createBooking({ mejaId, nama, tanggal, mulai, durasi }) {
  return withLock(async () => {
    const t = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [mejaId]);
    if (!t) throw new AppError(404, 'Meja tidak ditemukan.', 'TABLE_NOT_FOUND');
    const end = await checkSlot(t, { tanggal, mulai, durasi });
    const total = rateFor(t, mulai) * durasi;
    let code;
    for (let i = 0; i < 10; i += 1) {
      code = 'B-' + Math.floor(1000 + Math.random() * 9000);
      if (!(await db.one('SELECT id FROM bookings WHERE code=$1', [code]))) break;
    }
    await db.query(
      'INSERT INTO bookings (code, table_id, nickname, play_date, start_hour, duration, total) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [code, mejaId, nama, tanggal, mulai, durasi, total]);
    return { kode: code, nama, meja: t.name, mejaId, tanggal, mulai, selesai: end, durasi, total, status: 'aktif' };
  });
}

function rescheduleBooking(code, { mejaId, tanggal, mulai, durasi }) {
  return withLock(async () => {
    const b = await db.one(`SELECT * FROM bookings WHERE code=$1`, [code]);
    if (!b) throw new AppError(404, 'Booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
    if (b.status !== 'aktif') throw new AppError(409, 'Booking yang sudah dibatalkan atau selesai tidak bisa diubah.', 'INVALID_STATE');
    const t = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [mejaId]);
    if (!t) throw new AppError(404, 'Meja tidak ditemukan.', 'TABLE_NOT_FOUND');
    await checkSlot(t, { tanggal, mulai, durasi }, b.id);
    await db.query('UPDATE bookings SET table_id=$1, play_date=$2, start_hour=$3, duration=$4, total=$5 WHERE id=$6',
      [mejaId, tanggal, mulai, durasi, rateFor(t, mulai) * durasi, b.id]);
    return bookingView(await db.one('SELECT * FROM bookings WHERE id=$1', [b.id]), t.name);
  });
}

async function listBookings({ dari, sampai }) {
  const [rows, tables] = await Promise.all([
    db.query('SELECT * FROM bookings WHERE play_date >= $1 AND play_date <= $2 ORDER BY play_date, start_hour', [dari, sampai]),
    db.query('SELECT id, name FROM billiard_tables'),
  ]);
  const names = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  return rows.map((b) => bookingView(b, names[b.table_id]));
}

async function cancelBooking(code) {
  const b = await db.one(`SELECT * FROM bookings WHERE code=$1 AND status='aktif'`, [code]);
  if (!b) throw new AppError(404, 'Booking aktif dengan kode ini tidak ditemukan.', 'BOOKING_NOT_FOUND');
  await db.query(`UPDATE bookings SET status='dibatalkan' WHERE id=$1`, [b.id]);
  return { kode: b.code, status: 'dibatalkan' };
}

module.exports = {
  bookingView, createBooking, rescheduleBooking, listBookings, cancelBooking,
  tableView, listTables, emitTables, avgPlayMinutes, callNext, expireOverdue,
  computeQueueState, entryStatus, joinQueue, leaveQueue, seatEntry, skipEntry, setTableStatus,
};
