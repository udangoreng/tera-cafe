# Kontrak API Layanan AI (draf minggu 1)

Draf ini diusulkan oleh tim Gen AI dan perlu disepakati oleh tim Full-Stack (Cholby, Divananda) dan Data Science (Rafid) sebelum pengembangan dimulai. Format JSON, UTF-8.

## Aturan umum

- Dipanggil **server ke server** oleh back-end Express. Front-end tidak memanggil layanan ini.
- Autentikasi: header `X-API-Key` berisi `AI_SERVICE_KEY` (diatur lewat variabel lingkungan, tidak disimpan di repositori). Jika kunci tidak diatur di server, pemeriksaan dilewati (hanya untuk pengembangan lokal).
- Teks wajib terisi (setelah dipangkas spasi) dan maksimal 500 karakter.
- Usulan batas waktu di sisi back-end: 10 detik. Jika gagal atau kuota habis, back-end menampilkan pesan jelas ke pengguna dan aplikasi tetap bisa dipakai.
- Back-end menyimpan hasil `/predict-intent`, `/sentiment`, dan `/ask` ke database sebagai riwayat inferensi.

## Format error

```json
{ "error": { "code": "invalid_input", "message": "Input tidak valid atau kosong." } }
```

| Status | `code` | Kapan terjadi |
| --- | --- | --- |
| 401 | `unauthorized` | API key salah atau tidak ada |
| 422 | `invalid_input` | Teks kosong atau body tidak sesuai skema |
| 422 | `text_too_long` | Teks lebih dari 500 karakter |
| 429 | `quota_exceeded` | Dicadangkan untuk endpoint generatif yang menyusul (EX-3, EX-4, EX-5) |
| 503 | `service_unavailable` | Dicadangkan untuk endpoint generatif yang menyusul |
| 500 | `internal_error` | Kesalahan tak terduga di server |

## GET /health

Respons 200:

```json
{ "status": "ok", "intent_model": "intent-complement_nb-v1", "sentiment_model": "sentiment-logreg-v1", "generation_enabled": false }
```

## POST /predict-intent

Mengklasifikasikan maksud pertanyaan customer.

Request:

```json
{ "text": "Ada menu yang tidak pedas?" }
```

Response 200:

```json
{ "intent": "tanya_info", "confidence": 0.91, "model_version": "intent-complement_nb-v1" }
```

Nilai `intent`: `tanya_info`, `booking`, `feedback_keluhan`, `sapaan`, `di_luar_konteks`. `sapaan` dan `di_luar_konteks` bersama-sama setara dengan kelompok "lainnya" pada Project Plan, sehingga jumlah intent memenuhi minimal 4.

## POST /sentiment

Menilai sentimen kritik dan saran.

Request: `{ "text": "Meja nomor 3 bersih dan stafnya ramah" }`

Response 200: `{ "sentiment": "positif", "confidence": 0.88, "model_version": "sentiment-logreg-v1" }`

Nilai `sentiment`: `positif`, `negatif`.

## POST /ask

Menjawab atau mengarahkan pesan customer (dipakai web dan bot Telegram lewat back-end).

Request: `{ "text": "Tarif meja 2 kalau malam berapa?", "session_id": "opsional-maks-64-karakter" }`

Response 200:

```json
{
  "intent": "tanya_info",
  "routed_to": "answer",
  "answer": "...",
  "sources": ["tarif_malam"],
  "answer_source": "retrieved",
  "model_version": "intent-complement_nb-v1"
}
```

Nilai `routed_to` dan tindakan back-end:

| `routed_to` | Arti | Tindakan back-end |
| --- | --- | --- |
| `answer` | Dijawab dari data Tera Cafe | Tampilkan `answer` |
| `booking` | Pesan terkait booking | Arahkan ke fitur booking |
| `owner` | Feedback atau keluhan | Simpan dan teruskan ke owner |
| `greeting` | Sapaan | Tampilkan `answer` |
| `refusal` | Di luar konteks | Tampilkan penolakan sopan di `answer` |

`answer_source`: `generated` (disusun API generatif), `retrieved` (teks dokumen; dipakai saat API generatif tidak aktif, lambat, atau kuota habis), atau `template` (balasan tetap). `sources` berisi id potongan dokumen yang dipakai.

Kegagalan API generatif **tidak** mengembalikan 429 atau 503 pada `/ask`: layanan otomatis memakai `retrieved` sehingga aplikasi tetap berjalan.

## Endpoint yang menyusul (fitur tambahan)

Setelah pekerjaan wajib selesai dan disepakati bersama: ringkasan mingguan owner (EX-3), draf caption promo (EX-4), dan rekomendasi paket main dan makan (EX-5). Kontraknya ditambahkan di dokumen ini sebelum dikerjakan.
