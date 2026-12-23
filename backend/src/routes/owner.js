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
    if (a && typeof a.summary === 'string') { ringkasan = a.summary; sumber = a.used_llm === false ? 'template' : 'ai'; }
  } catch { /* pakai template */ }
  if (!ringkasan) {
    const jam = (h) => (h === null ? '-' : `${pad2(h)}.00`);
    ringkasan = `Minggu ${w.mingguMulai} s.d. ${w.mingguSelesai}: ${w.totalSesi} sesi main, jam paling ramai ${jam(w.jamRamai)}, jam paling sepi ${jam(w.jamSepi)}. `
      + `Feedback: ${w.sentimen.positif} positif, ${w.sentimen.negatif} negatif, ${w.sentimen.belumDianalisis} belum dianalisis.`;
  }
  ok(res, { mingguMulai: w.mingguMulai, mingguSelesai: w.mingguSelesai, adaData: true, ringkasan, sumber, angka: w });
}));

// Prediksi keramaian: model Data Science (FastAPI /ds/forecast), dipanggil lewat server.
// Data latihnya masih simulasi (berlabel), jadi respons diberi penanda sumber.
r.get('/forecast', asyncH(async (_req, res) => {
  try { ok(res, { ...(await ai.forecast()), sumberData: 'SIMULASI (dummy)' }); }
  catch { throw new AppError(503, 'Layanan prediksi belum tersedia. Dasbor tetap bisa dipakai.', 'AI_UNAVAILABLE'); }
}));

// KPI Data Science dengan filter hari/meja/jam (data simulasi, dipakai bila database belum punya riwayat sesi)
r.get('/ds-summary', validate(S.dsQuery, 'query'), asyncH(async (req, res) => {
  try { ok(res, await ai.dsSummary(req.query)); }
  catch { throw new AppError(503, 'Layanan analisis belum tersedia. Dasbor tetap bisa dipakai.', 'AI_UNAVAILABLE'); }
}));

// Draf caption promo jam sepi (EX-4): jam sepi dari prediksi; bila prediksi tak tersedia, dari riwayat database.
r.post('/promo-draft', asyncH(async (_req, res) => {
  let quietHours = [];
  try { quietHours = (await ai.quietHours()).quiet_hours || []; } catch { /* pakai database */ }
  if (!quietHours.length) {
    const s = await analytics.stats();
    if (s.jamSepi !== null) quietHours = [`Setiap hari ${pad2(s.jamSepi)}.00-${pad2(s.jamSepi + 1)}.00`];
  }
  if (!quietHours.length) throw new AppError(409, 'Belum ada data pemakaian untuk menentukan jam sepi.', 'NO_DATA');
  try {
    const a = await ai.promoCaption({ quietHours: quietHours.slice(0, 6) });
    ok(res, { caption: a.caption, sumber: a.used_llm === false ? 'template' : 'ai', jamSepi: quietHours });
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

const menuRow = (i) => ({ id: i.id, kategori: i.category, subkategori: i.subcategory, nama: i.name, harga: i.price, tersedia: i.available, gambar: i.image });
const dupName = (name, exceptId = 0) => db.one('SELECT id FROM menu_items WHERE LOWER(name)=LOWER($1) AND id<>$2', [name, exceptId]);

r.post('/menu', validate(S.menuCreate), asyncH(async (req, res) => {
  const { category, subcategory, name, price, available } = req.body;
  if (await dupName(name)) throw new AppError(409, 'Nama menu sudah ada.', 'DUPLICATE');
  const [row] = await db.query('INSERT INTO menu_items (category, subcategory, name, price, available) VALUES ($1,$2,$3,$4,$5) RETURNING *', [category, subcategory, name, price, available]);
  res.status(201).json({ success: true, data: menuRow(row) });
}));

r.patch('/menu/:id', validate(S.idParam, 'params'), validate(S.menuUpdate), asyncH(async (req, res) => {
  const item = await db.one('SELECT * FROM menu_items WHERE id=$1', [req.params.id]);
  if (!item) throw new AppError(404, 'Menu tidak ditemukan.', 'NOT_FOUND');
  const name = req.body.name ?? item.name;
  if (name !== item.name && await dupName(name, item.id)) throw new AppError(409, 'Nama menu sudah ada.', 'DUPLICATE');
  const price = req.body.price ?? item.price;
  const available = req.body.available ?? item.available;
  const image = req.body.image ?? item.image;
  await db.query('UPDATE menu_items SET name=$1, price=$2, available=$3, image=$4 WHERE id=$5', [name, price, available, image, item.id]);
  ok(res, { id: item.id, nama: name, harga: price, tersedia: available, gambar: image });
}));

r.delete('/menu/:id', validate(S.idParam, 'params'), asyncH(async (req, res) => {
  const item = await db.one('SELECT * FROM menu_items WHERE id=$1', [req.params.id]);
  if (!item) throw new AppError(404, 'Menu tidak ditemukan.', 'NOT_FOUND');
  await db.query('DELETE FROM menu_items WHERE id=$1', [item.id]);
  ok(res, { id: item.id, dihapus: true });
}));

module.exports = r;
