// Jawaban cadangan saat layanan AI mati/kuota habis (risiko di Project Plan, bagian E).
// Hanya memakai data Tera Cafe dari database; tidak mengarang.
const db = require('../db');
const config = require('../config');

const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
const has = (t, words) => words.some((w) => t.includes(w));

async function answer(message) {
  const t = message.toLowerCase();
  const { openHour, closeHour, nightStartHour, toleranceMin, stampHoursForFree } = config.rules;

  if (has(t, ['kritik', 'saran', 'komplain', 'keluhan', 'kecewa', 'mengecewakan', 'jelek', 'lambat'])) {
    return { intent: 'feedback', reply: 'Terima kasih masukannya. Pesanmu akan diteruskan ke owner.', action: { label: 'Kirim kritik & saran', href: '/bantuan' }, forwardFeedback: true };
  }
  if (has(t, ['book', 'reserv', 'pesan meja', 'antre', 'antrian', 'waiting'])) {
    return { intent: 'booking', reply: `Untuk booking atau daftar tunggu, gunakan halaman cek meja. Toleransi keterlambatan saat giliran tiba ${toleranceMin} menit.`, action: { label: 'Buka cek meja & booking', href: '/billiard' } };
  }
  if (has(t, ['tarif', 'harga meja', 'biaya main', 'billiard', 'sewa'])) {
    const tables = await db.query('SELECT * FROM billiard_tables ORDER BY id');
    const m = t.match(/meja\s*0?(\d)/);
    const pick = m ? tables.filter((x) => x.id === Number(m[1])) : tables;
    const lines = (pick.length ? pick : tables).map((x) => `${x.name}: siang ${rp(x.rate_day)}/jam, malam ${rp(x.rate_night)}/jam`);
    return { intent: 'tanya_info', reply: `${lines.join('\n')}\nTarif malam berlaku mulai ${nightStartHour}.00. Pembayaran di kasir.`, action: { label: 'Buka cek meja & booking', href: '/billiard' } };
  }
  if (has(t, ['jam buka', 'buka jam', 'tutup', 'jam operasional'])) {
    return { intent: 'tanya_info', reply: `Tera buka ${String(openHour).padStart(2, '0')}.00 sampai ${closeHour === 24 ? '24.00' : closeHour + '.00'}.` };
  }
  if (has(t, ['stempel', 'loyalty', 'gratis main'])) {
    return { intent: 'tanya_info', reply: `Main minimal 1 jam = 1 stempel. Kumpulkan ${stampHoursForFree} stempel untuk gratis main 1 jam.` };
  }
  if (has(t, ['menu', 'harga', 'kopi', 'minum', 'makan', 'snack'])) {
    const items = await db.query('SELECT * FROM menu_items WHERE available=true ORDER BY id');
    const hit = items.filter((i) => t.includes(i.name.toLowerCase()));
    if (hit.length) {
      return { intent: 'tanya_info', reply: hit.slice(0, 5).map((i) => `${i.name}: ${rp(i.price)}`).join('\n'), action: { label: 'Lihat menu lengkap', href: '/menu' } };
    }
    return { intent: 'tanya_info', reply: 'Daftar menu lengkap beserta harga ada di halaman menu. Harga dapat berubah sewaktu-waktu.', action: { label: 'Lihat menu', href: '/menu' } };
  }
  return { intent: 'lainnya', reply: 'Maaf, saya hanya bisa membantu soal menu, tarif, booking, dan aturan Tera Cafe & Billiard.' };
}

module.exports = { answer };
