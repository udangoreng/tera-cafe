const express = require('express');
const db = require('../db');
const core = require('../services/core');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const S = require('../validators/schemas');
const { AppError, asyncH, wib, addDays } = require('../lib');

const r = express.Router();
r.use(requireAuth()); // staff & owner
const ok = (res, data) => res.json({ success: true, data });

// Ringkasan halaman staf: meja, antrean, booking hari ini, permintaan QR
r.get('/overview', asyncH(async (_req, res) => {
  await core.expireOverdue();
  const [tables, st, bookings, requests, called] = await Promise.all([
    core.listTables(),
    core.computeQueueState(),
    db.query(`SELECT * FROM bookings WHERE play_date=$1 AND status='aktif' ORDER BY start_hour`, [wib().date]),
    db.query(`SELECT * FROM table_requests WHERE status='baru' ORDER BY id`),
    db.query(`SELECT * FROM queue_entries WHERE status='dipanggil' ORDER BY id`),
  ]);
  const names = Object.fromEntries(tables.map((t) => [t.id, t.nama]));
  ok(res, {
    meja: tables,
    antrean: [
      ...called.map((e) => ({ id: e.id, kode: e.code, nama: e.nickname, status: 'dipanggil', mejaId: e.held_table_id, batasDatang: new Date(e.expires_at).toISOString() })),
      ...st.waiting.map((e, i) => ({ id: e.id, kode: e.code, nama: e.nickname, status: 'menunggu', urutan: i + 1, pref: e.pref_table_id || 'any', durasi: e.duration, estimasiMenit: st.estimates.get(e.id) })),
    ],
    booking: bookings.map((b) => ({ id: b.id, kode: b.code, nama: b.nickname, meja: names[b.table_id], mejaId: b.table_id, mulai: b.start_hour, selesai: b.start_hour + b.duration })),
    permintaan: requests.map((q) => ({ id: q.id, mejaId: q.table_id, meja: names[q.table_id], tipe: q.type, dibuat: new Date(q.created_at).toISOString() })),
  });
}));

r.patch('/tables/:id', validate(S.idParam, 'params'), validate(S.staffTableUpdate), asyncH(async (req, res) =>
  ok(res, await core.setTableStatus(req.params.id, req.body.status, req.body.estimasiMenit))));

r.post('/queue/:id/seat', validate(S.idParam, 'params'), asyncH(async (req, res) => ok(res, await core.seatEntry(req.params.id))));
r.post('/queue/:id/skip', validate(S.idParam, 'params'), asyncH(async (req, res) => ok(res, await core.skipEntry(req.params.id))));

r.post('/requests/:id/handle', validate(S.idParam, 'params'), asyncH(async (req, res) => {
  const row = await db.one('SELECT * FROM table_requests WHERE id=$1', [req.params.id]);
  if (!row) throw new AppError(404, 'Permintaan tidak ditemukan.', 'NOT_FOUND');
  await db.query(`UPDATE table_requests SET status='ditangani', handled_at=now() WHERE id=$1`, [row.id]);
  ok(res, { id: row.id, status: 'ditangani' });
}));

r.post('/bookings/:id/complete', validate(S.idParam, 'params'), asyncH(async (req, res) => {
  const b = await db.one(`SELECT * FROM bookings WHERE id=$1 AND status='aktif'`, [req.params.id]);
  if (!b) throw new AppError(404, 'Booking aktif tidak ditemukan.', 'BOOKING_NOT_FOUND');
  await db.query(`UPDATE bookings SET status='selesai' WHERE id=$1`, [b.id]);
  ok(res, { id: b.id, status: 'selesai' });
}));

// Jadwal booking untuk halaman admin (semua status). Default: 60 hari ke belakang s.d. 60 hari ke depan.
r.get('/bookings', validate(S.bookingRange, 'query'), asyncH(async (req, res) => {
  const today = wib().date;
  ok(res, await core.listBookings({ dari: req.query.dari || addDays(today, -60), sampai: req.query.sampai || addDays(today, 60) }));
}));

r.post('/bookings', validate(S.staffBooking), asyncH(async (req, res) => res.status(201).json({ success: true, data: await core.createBooking(req.body) })));

r.patch('/bookings/:code', validate(S.codeParam, 'params'), validate(S.bookingReschedule), asyncH(async (req, res) =>
  ok(res, await core.rescheduleBooking(req.params.code, req.body))));

r.delete('/bookings/:code', validate(S.codeParam, 'params'), asyncH(async (req, res) => ok(res, await core.cancelBooking(req.params.code))));

r.get('/feedback', asyncH(async (_req, res) => {
  const rows = await db.query('SELECT * FROM feedback ORDER BY id DESC LIMIT 200');
  ok(res, rows.map((f) => ({ id: f.id, topik: f.topic, pesan: f.message, sumber: f.source, sentimen: f.sentiment, skor: f.sentiment_score, dibuat: new Date(f.created_at).toISOString() })));
}));

module.exports = r;
