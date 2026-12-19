# Kamus Data & Dokumentasi Simulasi (DS-6, DS-7)
Proyek: **A26-CS076 — Tera Cafe & Billiard (Magetan)**

> **Status Data:** Seluruh file CSV di folder `data/` berlabel **`data_simulasi`** atau **`data_simulasi_terkalibrasi_owner`**. Tidak ada data pribadi nyata pelanggan maupun transaksi kasir rahasia.

---

## 1. `intent_dataset_simulasi.csv` (224 baris)
Digunakan untuk melatih dan menguji model klasifikasi intent buatan sendiri (`AI-2`, `AI-3`, `AI-7`, `AI-8`).

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | string | ID unik baris (`INT-001` s.d. `INT-224`). |
| `text` | string | Pesan/pertanyaan pelanggan dalam Bahasa Indonesia (formal & santai/singkatan). |
| `intent` | kategorikal | 4 kelas: `tanya_info` (74), `booking` (54), `feedback_keluhan` (44), `lainnya` (52). Rasio imbalance awal ≈ 1,68. |
| `data_source` | string | Selalu `data_simulasi` (label sumber wajib). |
| `reviewed_by_ds` | boolean | `false` sebelum direview resmi tim Data Science; ubah `true` setelah validasi label. |

## 2. `sentiment_dataset_simulasi.csv` (160 baris)
Digunakan untuk melatih dan menguji model analisis sentimen kritik & saran anonim (`AI-9`).

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `id` | string | ID unik baris (`SEN-001` s.d. `SEN-160`). |
| `text` | string | Teks kritik/saran anonim pelanggan (tanpa identitas pengirim). |
| `sentiment` | kategorikal | 2 kelas: `positif` (90), `negatif` (70). Rasio imbalance awal ≈ 1,29. |
| `data_source` | string | Selalu `data_simulasi`. |
| `reviewed_by_ds` | boolean | `false` sebelum direview resmi tim Data Science. |

## 3. `billiard_usage_simulasi.csv` (data sesi 28 hari)
Dibuat otomatis oleh `training/generate_usage_data.py` (seed=42) dan dikalibrasi terhadap informasi operasional tim/owner:
- Rata-rata lama main: **~2 jam** (siang 1–2 jam, malam 2 jam, hari kerja 1,5–2 jam, weekend 2,5–3 jam).
- Customer telat >10 menit: **~20%**, paling sering jam **19.00–21.00**.
- 3 meja penuh & mengantre: **~30%** dari total jam buka (asumsi simulasi jam buka 10:00–24:00 = 14 jam/hari).
- Waktu tunggu saat penuh: **15–30 menit** (normal), **30–60 menit** (weekend malam).

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `session_id` | string | ID unik sesi simulasi (`SES-0001`, dst.). |
| `week_label` | string | Label minggu (`Minggu 1` s.d. `Minggu 4`, 23 Nov–20 Des 2026). |
| `iso_week` | string | Kode ISO minggu (`YYYY-Www`). |
| `date` | date | Tanggal sesi (`YYYY-MM-DD`). |
| `day_name` | string | Hari (`Senin`–`Minggu`). |
| `is_weekend` | boolean | `true` untuk Sabtu/Minggu, `false` untuk hari kerja. |
| `table_id` | string | `Meja 1`, `Meja 2`, atau `Meja 3`. |
| `time_slot` | string | `siang` (10:00–16:59) atau `malam` (17:00–23:59). |
| `start_hour` | int | Jam mulai bermain (10–22). |
| `start_time` / `end_time` | string | Waktu mulai & selesai (`HH:MM`, `24:00` untuk tengah malam). |
| `duration_minutes` | int | Durasi sewa (menit). |
| `was_queued` | boolean | Apakah sesi berasal dari waiting list saat semua meja penuh. |
| `wait_minutes` | int | Lama tunggu sebelum mulai main (0 jika tidak antre). |
| `arrival_delay_minutes` | int | Keterlambatan kedatangan saat giliran tiba (menit). |
| `is_late_over_10min` | boolean | `true` jika `arrival_delay_minutes > 10`. |
| `forfeited_10min_rule` | boolean | Simulasi giliran dialihkan saat terlambat >10 menit & antrean penuh. |
| `data_source` | string | `data_simulasi_terkalibrasi_owner`. |

## 4. `hourly_occupancy_simulasi.csv` (392 baris = 28 hari × 14 jam)
Rekap okupansi per jam untuk dasbor, analisis jam ramai/sepi, serta input fallback forecasting bila Data Science belum menyediakan file asli.

| Kolom | Tipe | Keterangan |
| :--- | :--- | :--- |
| `occupied_tables` | int | Jumlah meja terpakai bersamaan (0–3). |
| `all_tables_full` | boolean | `true` jika ketiga meja terpakai serentak (`occupied_tables == 3`). |
| `queue_count` | int | Jumlah antrean pada jam tersebut. |
| `avg_wait_minutes` | float | Rata-rata waktu tunggu (menit; `0` bila tidak ada antrean). |
| `late_count` | int | Jumlah sesi terlambat >10 menit yang mulai di jam tersebut. |

## Keterbatasan Data
- Data `billiard_usage_simulasi.csv` dan `hourly_occupancy_simulasi.csv` adalah **ilustrasi terkalibrasi**, bukan catatan transaksi asli kasir/POS Tera Cafe & Billiard.
- Asumsi jam buka simulasi (`10:00-24:00`) dan proporsi distribusi per jam perlu diverifikasi/disesuaikan saat data primer owner diterima.
- Dataset teks intent & sentimen masih perlu direview resmi (DS-7) dan ditambah contoh riil pelanggan pasca-demo.
