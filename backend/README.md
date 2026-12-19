# Tera Cafe & Billiard — Back-end (Express)

REST API untuk proyek A26-CS076. Express + Joi + PostgreSQL, semua endpoint di `/api/v1`.
Respons selalu `{ success, data }` atau `{ success:false, code, message, details }`. Nama field mengikuti front-end yang sudah ada (`nama`, `siang`, `malam`, `mulai`, `durasi`, ...).

## Menjalankan
```bash
cd backend && cp .env.example .env   # isi DATABASE_URL & JWT_SECRET
npm install
npm run migrate                      # buat tabel + seed meja, menu, akun staff/owner
npm run dev                          # http://localhost:5000/api/v1/health
npm test                             # 11 tes (pakai pg-mem, tanpa database sungguhan)
```
Akun dev (hanya di luar produksi, bila `SEED_*_PASSWORD` kosong): `staff/staff123`, `owner/owner123`. Di produksi wajib isi `SEED_STAFF_PASSWORD` dan `SEED_OWNER_PASSWORD`.
Deploy: Render (Start `npm start`, env sesuai `.env.example`) + PostgreSQL Neon. Set `CORS_ORIGINS` ke URL Netlify.

## Kontrak API
**Publik**
| Method | Path | Keterangan |
|---|---|---|
| GET | `/tables` | Status 3 meja (`kosong` / `terpakai` / `antrean`), tarif, estimasi selesai |
| GET | `/tables/stream` | SSE `event: tables` — status berubah tanpa muat ulang |
| GET | `/tables/:id` | Halaman meja dari QR; QR tidak valid → 404 dengan pesan |
| POST | `/tables/:id/requests` | `{tipe:'panggil_staf'|'selesai_main'}` dari QR |
| GET | `/tariffs`, `/menu` | Tarif, jam buka, toleransi; menu per kategori, tiap item punya `gambar` (path foto di front-end, mis. `/images/menu/nasi-goreng.jpg`, aturan slug sama dengan `menu.jsx`) |
| POST | `/bookings` | `{mejaId, nama, tanggal, mulai, durasi}` → kode `B-####`, total |
| GET/DELETE | `/bookings/:code` | Lihat / batalkan |
| POST | `/queue` | `{nama, pref:'any'|id, durasi}` → kode `A###`; 409 bila masih ada meja kosong |
| GET | `/queue` | Ringkasan antrean + estimasi pendaftar baru |
| GET/DELETE | `/queue/:code` | Urutan, `ahead`, `estimasiMenit`, `batasDatang`; batalkan |
| POST | `/feedback` | `{topik, pesan}` anonim; nomor HP/email ditolak |
| POST/GET | `/scores`, `/scores/weekly` | Papan skor, otomatis reset tiap Senin (WIB) |
| POST | `/chat` | `{pesan, sessionId, channel}` — web & Telegram memakai endpoint sama |
| POST | `/telegram/link` | Header `x-bot-secret`; `{kode, chatId}` mengaktifkan notifikasi giliran |

**Staf & owner (Bearer JWT)**: `POST /auth/login`, `GET /auth/me`, `GET /staff/overview`, `PATCH /staff/tables/:id` `{status, estimasiMenit}`, `POST /staff/queue/:id/seat|skip`, `POST /staff/requests/:id/handle`, `POST /staff/bookings/:id/complete`, `GET /staff/feedback`.
**Owner saja**: `GET /owner/analytics` (filter `hari, meja, jamDari, jamSampai, dari, sampai`), `GET /owner/weekly-summary`, `GET /owner/forecast`, `POST /owner/promo-draft`, `GET /owner/export/usage.csv`, `PATCH /owner/menu/:id` (`price`, `available`, `image`).

## Aturan bisnis
- Waiting list hanya bila semua meja tidak kosong. Saat staf mengosongkan meja, antrean pertama (sesuai preferensi meja) otomatis **dipanggil** dan meja berstatus `antrean` (ditahan).
- Toleransi **10 menit**: lewat batas → `terlewat`, meja dilepas, antrean berikutnya dipanggil (dicek tiap 30 detik dan setiap kali antrean dibaca).
- Estimasi waktu tunggu: estimasi selesai yang diisi staf (atau rata-rata durasi main bila kosong) diisi berurutan oleh antrean; ikut berubah saat antrean berkurang.
- Tarif malam mulai pukul 18.00; sesi tidak boleh melewati jam tutup 24.00; durasi 1–4 jam.
- Setiap sesi `terpakai → kosong` dicatat di `usage_logs` (tanpa identitas) sebagai sumber dasbor/prediksi Data Science.

## Integrasi layanan AI (hanya dari server)
Atur `AI_SERVICE_URL` + `AI_SERVICE_KEY`. Kontrak yang diasumsikan (sesuaikan dengan FastAPI tim Gen AI di `src/services/ai.js`): `/predict-sentiment`, `/chat`, `/weekly-summary`, `/promo-draft`, `/forecast`.
Bila AI mati/timeout/kuota habis: feedback tetap tersimpan (sentimen menyusul), `/chat` memakai jawaban cadangan dari data Tera di DB, endpoint owner memberi 503 berpesan jelas.

## Keamanan
Kunci & token hanya di env; Joi di semua input; helmet, CORS whitelist, rate limit (login, chat, feedback); tabel `feedback` tanpa IP/identitas; log tidak memuat body.

## Batasan prototipe
- Mutex antrean berlaku per proses (satu instance Render free tier cukup). Untuk multi-instance, ganti dengan `SELECT … FOR UPDATE`/advisory lock.
- Booking tidak mengubah status meja; staf tetap memperbarui status manual (sesuai cakupan MVP).
- Notifikasi Telegram tanpa `TELEGRAM_BOT_TOKEN` hanya dicatat di log (dry-run).
- Bot Telegram sendiri (polling/webhook) dibuat tim Gen AI; back-end menyediakan `/chat` dan `/telegram/link`.
