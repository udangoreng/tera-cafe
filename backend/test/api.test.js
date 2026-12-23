process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.SEED_STAFF_PASSWORD = 'staffpass';
process.env.SEED_OWNER_PASSWORD = 'ownerpass';
process.env.TELEGRAM_BOT_SECRET = 'botsecret';

const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { newDb } = require('pg-mem');
const db = require('../src/db');

let app; let staff; let owner;
const api = (m, p, tok) => { const r = request(app)[m]('/api/v1' + p); return tok ? r.set('Authorization', 'Bearer ' + tok) : r; };
const today = () => require('../src/lib').wib().date;

before(async () => {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  db.setPool(new Pool());
  await require('../src/db/migrate').migrate();
  app = require('../src/app').createApp();
  staff = (await api('post', '/auth/login').send({ username: 'staff', password: 'staffpass' })).body.data.token;
  owner = (await api('post', '/auth/login').send({ username: 'owner', password: 'ownerpass' })).body.data.token;
});

test('login salah ditolak, tanpa token tidak bisa ubah meja', async () => {
  const bad = await api('post', '/auth/login').send({ username: 'staff', password: 'x' });
  assert.equal(bad.status, 401);
  assert.equal((await api('patch', '/staff/tables/1').send({ status: 'terpakai' })).status, 401);
  assert.equal((await api('get', '/owner/analytics', staff)).status, 403);
});

test('tabel, tarif, menu tersedia', async () => {
  const t = await api('get', '/tables');
  assert.equal(t.body.data.length, 3);
  assert.equal(t.body.data[0].siang, 30000);
  const menu = (await api('get', '/menu')).body.data;
  assert.ok(menu.coffee['Espresso based'].length > 0);
  assert.equal(menu.food.Makanan.find((i) => i.nama === 'Nasi Goreng').gambar, '/images/menu/nasi-goreng.jpg');
  assert.equal((await api('get', '/tariffs')).body.data.toleransiMenit, 10);
});

test('QR tidak valid memberi pesan 404 jelas', async () => {
  const r = await api('get', '/tables/99');
  assert.equal(r.status, 404);
  assert.match(r.body.message, /QR tidak valid/);
});

test('booking: valid, total tarif, bentrok & input tidak valid', async () => {
  const body = { mejaId: 2, nama: 'Budi', tanggal: today(), mulai: 22, durasi: 1 };
  const ok = await api('post', '/bookings').send(body);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.total, 25000); // tarif malam meja 02
  assert.equal((await api('post', '/bookings').send({ ...body, nama: 'Ani' })).status, 409);
  assert.equal((await api('post', '/bookings').send({ ...body, nama: '' })).status, 400);
  assert.equal((await api('post', '/bookings').send({ ...body, mulai: 23, durasi: 3 })).status, 400);
  assert.equal((await api('post', '/bookings').send({ ...body, tanggal: '2020-01-01' })).status, 400);
  assert.equal((await api('get', '/bookings/' + ok.body.data.kode)).body.data.nama, 'Budi');
});

test('waiting list: ditolak saat ada meja kosong; alur penuh, panggil, toleransi 10 menit', async () => {
  assert.equal((await api('post', '/queue').send({ nama: 'Cici' })).status, 409);
  for (const id of [1, 2, 3]) await api('patch', '/staff/tables/' + id, staff).send({ status: 'terpakai', estimasiMenit: 30 });
  assert.equal((await api('get', '/tables')).body.data.every((t) => t.status === 'terpakai'), true);

  const a = await api('post', '/queue').send({ nama: 'Cici', durasi: 1 });
  const b = await api('post', '/queue').send({ nama: 'Dodi' });
  assert.equal(a.status, 201);
  assert.equal(a.body.data.urutan, 1);
  assert.equal(b.body.data.urutan, 2);
  // 3 meja: 2 antrean pertama mengisi slot paling awal; antrean ke-4 harus menunggu satu sesi penuh lagi
  await api('post', '/queue').send({ nama: 'Eka' });
  const f = await api('post', '/queue').send({ nama: 'Fani' });
  assert.ok(f.body.data.estimasiMenit > a.body.data.estimasiMenit);
  assert.equal(f.body.data.ahead, 3);
  assert.equal((await api('post', '/queue').send({ nama: 'cici' })).status, 409); // duplikat

  // meja 1 dikosongkan -> Cici otomatis dipanggil, meja ditahan
  await api('patch', '/staff/tables/1', staff).send({ status: 'kosong' });
  let s = (await api('get', '/queue/' + a.body.data.kode)).body.data;
  assert.equal(s.status, 'dipanggil');
  assert.equal((await api('get', '/tables/1')).body.data.status, 'antrean');
  assert.equal((await api('patch', '/staff/tables/1', staff).send({ status: 'terpakai' })).status, 409);

  // simulasi terlambat >10 menit
  await db.query(`UPDATE queue_entries SET expires_at=$1 WHERE code=$2`, [new Date(Date.now() - 60000), a.body.data.kode]);
  s = (await api('get', '/queue/' + a.body.data.kode)).body.data;
  assert.equal(s.status, 'terlewat');
  const bs = (await api('get', '/queue/' + b.body.data.kode)).body.data;
  assert.equal(bs.status, 'dipanggil'); // giliran pindah ke antrean berikutnya

  // staf mendudukkan Dodi -> meja terpakai
  const ov = (await api('get', '/staff/overview', staff)).body.data;
  const called = ov.antrean.find((x) => x.status === 'dipanggil');
  assert.equal((await api('post', `/staff/queue/${called.id}/seat`, staff)).status, 200);
  assert.equal((await api('get', '/tables/1')).body.data.status, 'terpakai');
});

test('QR: panggil staf masuk ke halaman staf sesuai meja; duplikat tidak dobel', async () => {
  const r1 = await api('post', '/tables/3/requests').send({ tipe: 'panggil_staf' });
  const r2 = await api('post', '/tables/3/requests').send({ tipe: 'panggil_staf' });
  assert.equal(r1.status, 201);
  assert.equal(r2.body.data.duplikat, true);
  const ov = (await api('get', '/staff/overview', staff)).body.data;
  assert.equal(ov.permintaan.find((p) => p.mejaId === 3).meja, 'Meja 03');
  assert.equal((await api('post', '/tables/3/requests').send({ tipe: 'x' })).status, 400);
});

test('kritik saran anonim: tersimpan tanpa identitas, tolak kosong & data pribadi', async () => {
  assert.equal((await api('post', '/feedback').send({ pesan: '' })).status, 400);
  const pii = await api('post', '/feedback').send({ pesan: 'hubungi saya 081234567890' });
  assert.equal(pii.status, 400);
  assert.equal((await api('post', '/feedback').send({ topik: 'Pelayanan', pesan: 'Pelayanan ramah sekali' })).status, 201);
  const list = (await api('get', '/staff/feedback', staff)).body.data;
  assert.equal(list.length, 1);
  assert.deepEqual(Object.keys(list[0]).sort(), ['dibuat', 'id', 'pesan', 'sentimen', 'skor', 'sumber', 'topik']);
  assert.equal((await api('get', '/staff/feedback')).status, 401);
});

test('chat: fallback FAQ saat AI mati, tolak di luar konteks, riwayat tersimpan', async () => {
  const t = (await api('post', '/chat').send({ pesan: 'Berapa tarif Meja 02?' })).body.data;
  assert.equal(t.sumber, 'fallback');
  assert.match(t.jawaban, /Rp20\.000/);
  const o = (await api('post', '/chat').send({ pesan: 'siapa presiden indonesia?' })).body.data;
  assert.equal(o.intent, 'lainnya');
  assert.equal((await api('post', '/chat').send({ pesan: '' })).status, 400);
  assert.equal((await api('post', '/chat').send({ pesan: 'x'.repeat(501) })).status, 400);
  assert.equal((await db.query('SELECT * FROM chat_history')).length, 2);
});

test('papan skor: validasi nama, hanya minggu ini, peringkat', async () => {
  assert.equal((await api('post', '/scores').send({ nama: '<script>', skor: 5 })).status, 400);
  await api('post', '/scores').send({ nama: 'Raka', skor: 10 });
  await api('post', '/scores').send({ nama: 'Raka', skor: 30 });
  await api('post', '/scores').send({ nama: 'Sinta', skor: 20 });
  await db.query(`INSERT INTO scores (nickname, score, week_start) VALUES ('Lama', 999, '2020-01-06')`);
  const p = (await api('get', '/scores/weekly')).body.data.papan;
  assert.deepEqual(p.map((x) => [x.nama, x.skor]), [['Raka', 30], ['Sinta', 20]]);
});

test('owner: analitik, ringkasan mingguan, ekspor CSV, telegram link', async () => {
  const a = (await api('get', '/owner/analytics?meja=1', owner)).body.data;
  assert.ok(a.totalSesi >= 1);
  assert.equal(a.persenGiliranTerlambat, 50); // 1 terlewat, 1 duduk
  const w = (await api('get', '/owner/weekly-summary', owner)).body.data;
  assert.equal(w.adaData, true);
  const empty = (await api('get', '/owner/weekly-summary?minggu=2020-01-06', owner)).body.data;
  assert.equal(empty.ringkasan, 'Belum ada data');
  assert.match((await api('get', '/owner/export/usage.csv', owner)).text, /^tanggal,jam_mulai/);
  assert.equal((await api('post', '/owner/promo-draft', owner)).status, 503);
  assert.equal((await api('post', '/telegram/link').send({ kode: 'A001', chatId: 1 })).status, 401);
});

test('endpoint tidak dikenal & JSON rusak ditangani', async () => {
  assert.equal((await api('get', '/nope')).status, 404);
  const bad = await request(app).post('/api/v1/bookings').set('Content-Type', 'application/json').send('{bad');
  assert.equal(bad.status, 400);
});

test('admin: jadwal booking, tambah, ubah jadwal, batalkan', async () => {
  const d = require('../src/lib').addDays(today(), 3);
  assert.equal((await api('get', '/staff/bookings')).status, 401);
  const bad = await api('post', '/staff/bookings', staff).send({ mejaId: 1, nama: 'R', tanggal: d, mulai: 15, durasi: 1 });
  assert.equal(bad.status, 400);
  const mk = await api('post', '/staff/bookings', staff).send({ mejaId: 1, nama: 'Raka · via WhatsApp', tanggal: d, mulai: 15, durasi: 2 });
  assert.equal(mk.status, 201);
  const kode = mk.body.data.kode;
  const clash = await api('post', '/staff/bookings', staff).send({ mejaId: 1, nama: 'Dewi', tanggal: d, mulai: 16, durasi: 1 });
  assert.equal(clash.status, 409);
  const list = (await api('get', '/staff/bookings', staff)).body.data;
  assert.ok(list.find((b) => b.kode === kode && b.status === 'aktif'));
  // ubah jadwal ke slot yang tumpang tindih dengan dirinya sendiri harus boleh
  const mv = await api('patch', `/staff/bookings/${kode}`, staff).send({ mejaId: 1, tanggal: d, mulai: 16, durasi: 2 });
  assert.equal(mv.status, 200);
  assert.equal(mv.body.data.mulai, 16);
  assert.equal((await api('delete', `/staff/bookings/${kode}`, staff)).status, 200);
  assert.equal((await api('patch', `/staff/bookings/${kode}`, staff).send({ mejaId: 1, tanggal: d, mulai: 16, durasi: 1 })).status, 409);
});

test('owner: tambah, ubah nama, dan hapus menu', async () => {
  assert.equal((await api('post', '/owner/menu', staff).send({ category: 'coffee', subcategory: 'Espresso based', name: 'Kopi Uji', price: 17000 })).status, 403);
  const mk = await api('post', '/owner/menu', owner).send({ category: 'coffee', subcategory: 'Espresso based', name: 'Kopi Uji', price: 17000 });
  assert.equal(mk.status, 201);
  const id = mk.body.data.id;
  assert.equal((await api('post', '/owner/menu', owner).send({ category: 'coffee', subcategory: 'Espresso based', name: 'kopi uji', price: 1000 })).status, 409);
  const up = await api('patch', `/owner/menu/${id}`, owner).send({ name: 'Kopi Uji 2', price: 18000 });
  assert.equal(up.body.data.nama, 'Kopi Uji 2');
  assert.ok((await api('get', '/menu')).body.data.coffee['Espresso based'].some((i) => i.nama === 'Kopi Uji 2'));
  assert.equal((await api('delete', `/owner/menu/${id}`, owner)).status, 200);
  assert.equal((await api('delete', `/owner/menu/${id}`, owner)).status, 404);
});

test('integrasi AI: respons FastAPI dinormalkan (aksi chat, ringkasan, promo, prediksi)', async () => {
  const ai = require('../src/services/ai');
  const orig = { ...ai };
  const seen = {};
  ai.chat = async () => ({ reply: 'Terima kasih masukannya.', intent: 'feedback_keluhan', confidence: 0.9, action: 'forward_owner' });
  ai.predictSentiment = async () => ({ sentiment: 'negatif', confidence: 0.8 });
  ai.weeklySummary = async (w) => { seen.weekly = w; return { summary: 'Ringkasan uji.', used_llm: true }; };
  ai.quietHours = async () => ({ quiet_hours: ['Selasa 14.00-16.00'] });
  ai.promoCaption = async (p) => { seen.promo = p; return { caption: 'Yuk main!', used_llm: false }; };
  ai.forecast = async () => ({ model_terpilih: 'RandomForest', prediksi: [], slot_sepi: ['Selasa 14.00-16.00'], keterbatasan: [] });
  try {
    const chat = await api('post', '/chat').send({ pesan: 'pelayanannya lambat banget', channel: 'web' });
    assert.equal(chat.body.data.aksi.href, '/bantuan');
    assert.equal(chat.body.data.sumber, 'ai');
    const fb = (await api('get', '/staff/feedback', staff)).body.data;
    assert.ok(fb.some((f) => f.pesan === 'pelayanannya lambat banget' && f.sentimen === 'negatif' && f.skor === 0.8));

    const ws = await api('get', '/owner/weekly-summary', owner);
    assert.equal(ws.body.data.ringkasan, 'Ringkasan uji.');
    assert.ok(seen.weekly.mingguMulai); // dipetakan ke week_label/metrics di ai.js

    const promo = await api('post', '/owner/promo-draft', owner);
    assert.equal(promo.body.data.caption, 'Yuk main!');
    assert.equal(promo.body.data.sumber, 'template');
    assert.deepEqual(seen.promo.quietHours, ['Selasa 14.00-16.00']);

    const fc = await api('get', '/owner/forecast', owner);
    assert.equal(fc.body.data.model_terpilih, 'RandomForest');
    assert.equal(fc.body.data.sumberData, 'SIMULASI (dummy)');
    assert.equal((await api('get', '/owner/forecast', staff)).status, 403);
  } finally {
    Object.assign(ai, orig);
  }
});
