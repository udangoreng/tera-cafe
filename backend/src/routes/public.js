
const express = require('express');
const db = require('../db');
const config = require('../config');
const core = require('../services/core');
const ai = require('../services/ai');
const faq = require('../services/faq');
const sse = require('../services/sse');
const { validate } = require('../middleware/validate');
const S = require('../validators/schemas');
const { AppError, asyncH, wib, weekStart, withLock } = require('../lib');

const r = express.Router();
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

/* ---- Meja ---- */
r.get('/tables', asyncH(async (_req, res) => ok(res, await core.listTables())));

r.get('/tables/stream', asyncH(async (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.flushHeaders();
  res.write(`event: tables\ndata: ${JSON.stringify(await core.listTables())}\n\n`);
  sse.addClient(res);
}));

// Halaman khusus meja untuk QR (EX-1). QR tidak valid -> pesan, bukan error.
r.get('/tables/:id', validate(S.idParam, 'params'), asyncH(async (req, res) => {
  const t = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [req.params.id]);
  if (!t) throw new AppError(404, 'QR tidak valid atau meja tidak ditemukan. Hubungi staf ya.', 'TABLE_NOT_FOUND');
  ok(res, core.tableView(t));
}));

r.post('/tables/:id/requests', validate(S.idParam, 'params'), validate(S.tableRequest), asyncH(async (req, res) => {
  const t = await db.one('SELECT * FROM billiard_tables WHERE id=$1', [req.params.id]);
  if (!t) throw new AppError(404, 'QR tidak valid atau meja tidak ditemukan. Hubungi staf ya.', 'TABLE_NOT_FOUND');
  const type = req.body.tipe;
  if (type === 'selesai_main' && t.status !== 'terpakai') {
    throw new AppError(409, 'Meja ini sedang tidak dalam sesi bermain.', 'INVALID_STATE');
  }
  const pending = await db.one(`SELECT * FROM table_requests WHERE table_id=$1 AND type=$2 AND status='baru'`, [t.id, type]);
  if (pending) return ok(res, { id: pending.id, mejaId: t.id, tipe: type, status: 'baru', duplikat: true });
  const [row] = await db.query('INSERT INTO table_requests (table_id, type) VALUES ($1,$2) RETURNING id', [t.id, type]);
  ok(res, { id: row.id, mejaId: t.id, tipe: type, status: 'baru' }, 201);
}));

/* ---- Tarif & menu ---- */
r.get('/tariffs', asyncH(async (_req, res) => {
  const { openHour, closeHour, nightStartHour, toleranceMin, stampHoursForFree } = config.rules;
  const tables = await db.query('SELECT * FROM billiard_tables ORDER BY id');
  ok(res, {
    meja: tables.map((t) => ({ id: t.id, nama: t.name, siang: t.rate_day, malam: t.rate_night })),
    jamBuka: openHour, jamTutup: closeHour, mulaiTarifMalam: nightStartHour, toleransiMenit: toleranceMin,
    stempel: { jamPerStempel: 1, stempelUntukGratis: stampHoursForFree },
  });
}));

r.get('/menu', asyncH(async (_req, res) => {
  const items = await db.query('SELECT * FROM menu_items ORDER BY id');
  const grouped = {};
  for (const i of items) {
    grouped[i.category] = grouped[i.category] || {};
    (grouped[i.category][i.subcategory] = grouped[i.category][i.subcategory] || []).push({ id: i.id, nama: i.name, harga: i.price, tersedia: i.available, gambar: i.image });
  }
  ok(res, grouped);
}));

/* ---- Booking ---- */
r.post('/bookings', validate(S.booking), asyncH(async (req, res) => ok(res, await core.createBooking(req.body), 201)));


r.get('/bookings/:code', validate(S.codeParam, 'params'), asyncH(async (req, res) => {
  const b = await db.one('SELECT * FROM bookings WHERE code=$1', [req.params.code]);
  if (!b) throw new AppError(404, 'Kode booking tidak ditemukan.', 'BOOKING_NOT_FOUND');
  const t = await db.one('SELECT name FROM billiard_tables WHERE id=$1', [b.table_id]);
  ok(res, core.bookingView(b, t.name));
}));

r.delete('/bookings/:code', validate(S.codeParam, 'params'), asyncH(async (req, res) => ok(res, await core.cancelBooking(req.params.code))));

/* ---- Waiting list ---- */
r.post('/queue', validate(S.queueJoin), asyncH(async (req, res) => ok(res, await core.joinQueue(req.body), 201)));

r.get('/queue', asyncH(async (_req, res) => {
  await core.expireOverdue();
  const st = await core.computeQueueState();
  const called = await db.query(`SELECT code FROM queue_entries WHERE status='dipanggil'`);
  ok(res, {
    menunggu: st.waiting.length,
    sedangDipanggil: called.map((c) => c.code),
    // antrean kosong tidak menampilkan estimasi (EX-2)
    estimasiMenitUntukPendaftarBaru: (await core.listTables()).some((t) => t.status === 'kosong') ? null : st.nextFree,
    toleransiMenit: config.rules.toleranceMin,
  });
}));

r.get('/queue/:code', validate(S.codeParam, 'params'), asyncH(async (req, res) => {
  await core.expireOverdue();
  ok(res, await core.entryStatus(req.params.code));
}));

r.delete('/queue/:code', validate(S.codeParam, 'params'), asyncH(async (req, res) => ok(res, await core.leaveQueue(req.params.code))));

/* ---- Kritik & saran anonim ---- */
async function storeFeedback(topic, message, source) {
  let sentiment = null; let score = null;
  try {
    const a = await ai.predictSentiment(message);
    if (['positif', 'negatif'].includes(a.sentiment)) { sentiment = a.sentiment; score = Number(a.confidence ?? a.score) || null; }
  } catch { /* layanan AI mati: feedback tetap tersimpan, sentimen menyusul */ }
  const [row] = await db.query(
    'INSERT INTO feedback (topic, message, source, sentiment, sentiment_score) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [topic, message, source, sentiment, score]);
  return row.id;
}

r.post('/feedback', validate(S.feedback), asyncH(async (req, res) => {
  await storeFeedback(req.body.topik, req.body.pesan, 'web');
  ok(res, { tersimpan: true, pesan: 'Terima kasih! Masukanmu sudah dikirim secara anonim.' }, 201);
}));

/* ---- Papan skor mingguan ---- */
r.post('/scores', validate(S.score), asyncH(async (req, res) => {
  await db.query('INSERT INTO scores (nickname, score, week_start) VALUES ($1,$2,$3)', [req.body.nama, req.body.skor, weekStart()]);
  ok(res, { tersimpan: true }, 201);
}));

r.get('/scores/weekly', asyncH(async (_req, res) => {
  const ws = weekStart();
  const rows = await db.query('SELECT nickname, score FROM scores WHERE week_start=$1', [ws]);
  const best = {};
  for (const s of rows) { const k = s.nickname.toLowerCase(); if (!best[k] || s.score > best[k].skor) best[k] = { nama: s.nickname, skor: s.score }; }
  ok(res, { mingguMulai: ws, papan: Object.values(best).sort((a, b) => b.skor - a.skor).slice(0, 10).map((x, i) => ({ peringkat: i + 1, ...x })) });
}));

/* ---- Asisten chat (web & Telegram memakai endpoint yang sama) ---- */
r.post('/chat', validate(S.chat), asyncH(async (req, res) => {
  const { pesan, sessionId, channel, history = [] } = req.body;

  let out;
  let source = 'ai';

  try {
    out = await ai.chat({
      message: pesan,
      session_id: sessionId || null,
      channel,
      history,
    });

    if (!out || typeof out.reply !== 'string') {
      throw new Error('respons AI tidak valid');
    }
  } catch {
    out = await faq.answer(pesan);
    source = 'fallback';
  }

  // FastAPI memberi aksi berupa kata (none/booking/forward_owner/refused/package); FAQ cadangan memberi objek.
  // Front-end menerima satu bentuk: { label, href } atau null.
  const ACTIONS = {
    booking: { label: 'Buka cek meja & booking', href: '/billiard' },
    package: { label: 'Buka cek meja & booking', href: '/billiard' },
    forward_owner: { label: 'Kirim kritik & saran', href: '/bantuan' },
  };
  const action = typeof out.action === 'string' ? (ACTIONS[out.action] || null) : (out.action || null);
  const intent = out.intent || 'lainnya';
  const isFeedback = ['feedback', 'feedback_keluhan'].includes(intent) || out.action === 'forward_owner';

  if (isFeedback && out.forwardFeedback !== false) {
    // feedback/keluhan lewat chat diteruskan ke owner secara anonim
    await storeFeedback('Lainnya', pesan.slice(0, 1000), channel).catch(() => {});
  }

  await db.query(
    'INSERT INTO chat_history (channel, session_id, message, intent, reply, source) VALUES ($1,$2,$3,$4,$5,$6)',
    [channel, sessionId || null, pesan, intent, out.reply, source]
  );

  ok(res, {
    jawaban: out.reply,
    intent,
    aksi: action,
    sumber: source,
  });
}));

/* ---- Tautan akun Telegram dengan kode antrean (dipanggil bot) ---- */
r.post('/telegram/link', validate(S.telegramLink), asyncH(async (req, res) => {
  const secret = config.telegram.botSecret;
  if (!secret || req.headers['x-bot-secret'] !== secret) throw new AppError(401, 'Bot tidak berwenang.', 'UNAUTHENTICATED');
  const e = await db.one(`SELECT * FROM queue_entries WHERE code=$1 AND status IN ('menunggu','dipanggil') ORDER BY id DESC LIMIT 1`, [req.body.kode]);
  if (!e) throw new AppError(404, 'Kode antrean aktif tidak ditemukan.', 'QUEUE_NOT_FOUND');
  await db.query('UPDATE queue_entries SET telegram_chat_id=$1 WHERE id=$2', [String(req.body.chatId), e.id]);
  ok(res, { kode: e.code, aktif: true });
}));

module.exports = r;
module.exports.storeFeedback = storeFeedback;
