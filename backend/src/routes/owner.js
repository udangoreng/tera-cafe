const express = require('express');
const db = require('../db');
const analytics = require('../services/analytics');
const ai = require('../services/ai');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const S = require('../validators/schemas');
const { AppError, asyncH, wib, pad2 } = require('../lib');

const r = express.Router();
r.use(requireAuth('owner'));
const ok = (res, data) => res.json({ success: true, data });

r.get('/analytics', validate(S.analyticsQuery, 'query'), asyncH(async (req, res) => ok(res, await analytics.stats(req.query))));

// Ringkasan mingguan (EX-3): angka hanya dari dasbor; teks narasi dari AI bila tersedia
r.get('/weekly-summary', validate(S.weekQuery, 'query'), asyncH(async (req, res) => {
  const w = await analytics.weekly(req.query.minggu);
  if (!w.hasData) return ok(res, { mingguMulai: w.mingguMulai, mingguSelesai: w.mingguSelesai, adaData: false, ringkasan: 'Belum ada data' });
  let ringkasan; let sumber = 'template';
  try {
    const a = await ai.weeklySummary(w);
    if (a && typeof a.summary === 'string') { ringkasan = a.summary; sumber = 'ai'; }
  } catch { /* pakai template */ }
  if (!ringkasan) {
    const jam = (h) => (h === null ? '-' : `${pad2(h)}.00`);
    ringkasan = `Minggu ${w.mingguMulai} s.d. ${w.mingguSelesai}: ${w.totalSesi} sesi main, jam paling ramai ${jam(w.jamRamai)}, jam paling sepi ${jam(w.jamSepi)}. `
      + `Feedback: ${w.sentimen.positif} positif, ${w.sentimen.negatif} negatif, ${w.sentimen.belumDianalisis} belum dianalisis.`;
  }
  ok(res, { mingguMulai: w.mingguMulai, mingguSelesai: w.mingguSelesai, adaData: true, ringkasan, sumber, angka: w });
}));

// Prediksi keramaian / draf promo: diteruskan ke layanan AI/DS lewat server
r.get('/forecast', asyncH(async (_req, res) => {
  const s = await analytics.stats();
  try { ok(res, await ai.forecast({ hours: s.sesiPerJam })); }
  catch { throw new AppError(503, 'Layanan prediksi belum tersedia. Dasbor tetap bisa dipakai.', 'AI_UNAVAILABLE'); }
}));

r.post('/promo-draft', asyncH(async (_req, res) => {
  const s = await analytics.stats();
  if (!s.totalSesi) throw new AppError(409, 'Belum ada data pemakaian untuk menentukan jam sepi.', 'NO_DATA');
  const tables = await db.query('SELECT name, rate_day, rate_night FROM billiard_tables ORDER BY id');
  try {
    const a = await ai.promoDraft({ quiet_hour: s.jamSepi, tariffs: tables });
    ok(res, { caption: a.caption, sumber: 'ai' });
  } catch {
    throw new AppError(503, 'Layanan AI sedang tidak tersedia. Coba lagi nanti.', 'AI_UNAVAILABLE');
  }
}));

// Ekspor data pemakaian untuk Data Science / dasbor Streamlit (DS-4). Tanpa identitas customer.
r.get('/export/usage.csv', asyncH(async (_req, res) => {
  const rows = await db.query('SELECT * FROM usage_logs ORDER BY started_at');
  const lines = ['tanggal,jam_mulai,meja,durasi_menit,sumber'];
  for (const l of rows) {
    const w = wib(new Date(l.started_at));
    const dur = l.ended_at ? Math.round((new Date(l.ended_at) - new Date(l.started_at)) / 60000) : '';
    lines.push(`${w.date},${pad2(w.hour)}:${pad2(w.minute)},${l.table_id},${dur},${l.source}`);
  }
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="usage.csv"' }).send(lines.join('\n') + '\n');
}));

r.patch('/menu/:id', validate(S.idParam, 'params'), validate(S.menuUpdate), asyncH(async (req, res) => {
  const item = await db.one('SELECT * FROM menu_items WHERE id=$1', [req.params.id]);
  if (!item) throw new AppError(404, 'Menu tidak ditemukan.', 'NOT_FOUND');
  const price = req.body.price ?? item.price;
  const available = req.body.available ?? item.available;
  const image = req.body.image ?? item.image;
  await db.query('UPDATE menu_items SET price=$1, available=$2, image=$3 WHERE id=$4', [price, available, image, item.id]);
  ok(res, { id: item.id, nama: item.name, harga: price, tersedia: available, gambar: image });
}));

module.exports = r;
