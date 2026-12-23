
const Joi = require('joi');
const config = require('../config');
const { wib, addDays } = require('../lib');

const { openHour, closeHour, maxDurationHours, maxBookingDaysAhead } = config.rules;

// Pola nomor HP / email: dipakai untuk menolak data pribadi di kolom bebas (sama dengan front-end)
const PII = /(\+?62|\b0)\s?8[\d\s-]{7,}|\S+@\S+\.\S+/;
const noPII = (value, helpers) => (PII.test(value) ? helpers.error('any.pii') : value);

const nickname = Joi.string().trim().min(1).max(30)
  .pattern(/^[\p{L}\p{N} ._'-]+$/u)
  .messages({
    'string.empty': 'Isi nama panggilan dulu ya.',
    'any.required': 'Isi nama panggilan dulu ya.',
    'string.max': 'Nama panggilan maksimal 30 karakter.',
    'string.pattern.base': 'Nama panggilan hanya boleh huruf, angka, spasi, titik, garis bawah, atau strip.',
  });

const id = Joi.number().integer().positive();
const duration = Joi.number().integer().min(1).max(maxDurationHours)
  .messages({ 'number.max': `Durasi maksimal ${maxDurationHours} jam.`, 'number.min': 'Durasi minimal 1 jam.' });

const ymd = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((v, h) => {
  if (Number.isNaN(Date.parse(v + 'T00:00:00Z'))) return h.error('any.invalid');
  return v;
}).messages({ 'string.pattern.base': 'Format tanggal harus YYYY-MM-DD.' });

const schemas = {
  login: Joi.object({
    username: Joi.string().trim().max(50).required(),
    password: Joi.string().max(200).required(),
  }),

  booking: Joi.object({
    mejaId: id.required(),
    nama: nickname.required(),
    tanggal: ymd.required().custom((v, h) => {
      const today = wib().date;
      if (v < today) return h.message('Tanggal booking tidak boleh sudah lewat.');
      if (v > addDays(today, maxBookingDaysAhead)) return h.message(`Booking maksimal ${maxBookingDaysAhead} hari ke depan.`);
      return v;
    }),
    mulai: Joi.number().integer().min(openHour).max(closeHour - 1).required()
      .messages({ 'number.min': `Jam buka mulai ${openHour}.00.`, 'number.max': 'Jam mulai melewati jam tutup.' }),
    durasi: duration.required(),
  }),

  queueJoin: Joi.object({
    nama: nickname.required(),
    pref: Joi.alternatives(Joi.string().valid('any'), id).default('any'),
    durasi: duration.default(1),
  }),

  feedback: Joi.object({
    topik: Joi.string().valid('Pelayanan', 'Makanan & minuman', 'Meja billiard', 'Kebersihan & fasilitas', 'Harga', 'Lainnya').default('Lainnya'),
    pesan: Joi.string().trim().min(5).max(1000).custom(noPII).required().messages({
      'string.empty': 'Isi kritik/saran tidak boleh kosong.',
      'string.min': 'Isi kritik/saran minimal 5 karakter.',
      'string.max': 'Isi kritik/saran maksimal 1000 karakter.',
      'any.required': 'Isi kritik/saran tidak boleh kosong.',
      'any.pii': 'Jangan cantumkan nomor HP atau email agar tetap anonim.',
    }),
  }),

  score: Joi.object({
    nama: nickname.required(),
    skor: Joi.number().integer().min(0).max(9999).required()
      .messages({ 'number.base': 'Skor harus berupa angka.', 'number.max': 'Skor maksimal 9999.' }),
  }),

  // Validasi pesan chatbot
  chat: Joi.object({
    pesan: Joi.string().trim().min(1).max(500).required().messages({
      'string.empty': 'Pesan tidak boleh kosong.',
      'string.max': 'Pesan terlalu panjang (maksimal 500 karakter).',
      'any.required': 'Pesan tidak boleh kosong.',
    }),

    sessionId: Joi.string()
      .trim()
      .max(64)
      .pattern(/^[\w-]+$/)
      .allow(null, ''),

    channel: Joi.string()
      .valid('web', 'telegram')
      .default('web'),

    // Riwayat percakapan sebelumnya untuk konteks chatbot
    history: Joi.array()
      .items(
        Joi.object({
          role: Joi.string()
            .valid('user', 'assistant')
            .required(),

          content: Joi.string()
            .trim()
            .min(1)
            .max(500)
            .required(),
        })
      )
      .max(8)
      .default([]),
  }),

  tableRequest: Joi.object({
    tipe: Joi.string().valid('panggil_staf', 'selesai_main').required(),
  }),

  staffTableUpdate: Joi.object({
    status: Joi.string().valid('kosong', 'terpakai').required(),
    // perkiraan lama sesi (menit) saat menandai terpakai -> dasar estimasi waktu tunggu
    estimasiMenit: Joi.number().integer().min(5).max(300),
  }),

  menuUpdate: Joi.object({
    name: Joi.string().trim().min(2).max(60).messages({ 'string.min': 'Nama menu minimal 2 huruf.', 'string.max': 'Nama menu maksimal 60 karakter.', 'string.empty': 'Isi nama menu.' }),
    price: Joi.number().integer().min(0).max(1000000),
    available: Joi.boolean(),
    // path foto di front-end (/images/menu/...) atau URL https
    image: Joi.string().trim().max(300).pattern(/^(\/images\/menu\/[\w.\-]+|https:\/\/\S+)$/),
  }).or('name', 'price', 'available', 'image'),

  menuCreate: Joi.object({
    category: Joi.string().trim().min(1).max(40).required(),
    subcategory: Joi.string().trim().min(1).max(60).required(),
    name: Joi.string().trim().min(2).max(60).required().messages({ 'string.min': 'Nama menu minimal 2 huruf.', 'string.empty': 'Isi nama menu.', 'any.required': 'Isi nama menu.' }),
    price: Joi.number().integer().min(1).max(1000000).required().messages({ 'any.required': 'Isi harga menu.', 'number.min': 'Isi harga menu.', 'number.base': 'Harga harus berupa angka.' }),
    available: Joi.boolean().default(true),
  }),

  telegramLink: Joi.object({
    kode: Joi.string().trim().uppercase().pattern(/^A\d{3,}$/).required(),
    chatId: Joi.alternatives(Joi.string(), Joi.number()).required(),
  }),

  analyticsQuery: Joi.object({
    hari: Joi.number().integer().min(0).max(6),          // 0 = Minggu
    meja: id,
    jamDari: Joi.number().integer().min(0).max(23),
    jamSampai: Joi.number().integer().min(0).max(23),
    dari: ymd,
    sampai: ymd,
  }),

  dsQuery: Joi.object({
    hari: Joi.array().items(Joi.string().valid('Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu')).single(),
    meja: Joi.array().items(id).single(),
    jam_min: Joi.number().integer().min(0).max(23),
    jam_max: Joi.number().integer().min(0).max(23),
  }),

  weekQuery: Joi.object({ minggu: ymd }),
  idParam: Joi.object({ id: id.required() }),
  codeParam: Joi.object({ code: Joi.string().trim().uppercase().max(12).pattern(/^[A-Z0-9-]+$/).required() }),
  dateQuery: Joi.object({ tanggal: ymd }),
};

// Booking dari halaman admin: nama pemesan bebas (mis. "Raka · via WhatsApp"), 2-60 karakter
const staffName = Joi.string().trim().min(2).max(60).required().messages({
  'string.empty': 'Isi nama pemesan (minimal 2 huruf).', 'string.min': 'Isi nama pemesan (minimal 2 huruf).',
  'string.max': 'Nama pemesan maksimal 60 karakter.', 'any.required': 'Isi nama pemesan (minimal 2 huruf).',
});
schemas.staffBooking = schemas.booking.keys({ nama: staffName });
schemas.bookingReschedule = schemas.booking.fork('nama', (f) => f.optional()).fork(['mejaId', 'tanggal', 'mulai', 'durasi'], (f) => f.required());
schemas.bookingRange = Joi.object({ dari: ymd, sampai: ymd });

module.exports = schemas;
