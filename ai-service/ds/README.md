# Data Science — Tera Cafe & Billiard (A26-CS076)
> **Semua data di folder ini adalah SIMULASI (dummy) berlabel `sumber_data=SIMULASI`**, dibuat tim karena rekap pemakaian asli owner belum tersedia. Hasilnya ilustrasi, bukan kondisi operasional nyata. Begitu owner memberi rekap (tanggal, jam, meja, durasi), unggah lewat dasbor / ganti `data/clean/usage_clean.csv`, lalu jalankan `python -m ds.build_all`.

## DS-1 Peran data & pertanyaan bisnis
**Peran data:** mengubah catatan pemakaian meja menjadi gambaran jam ramai/sepi, perilaku keterlambatan, dan prediksi keramaian, sehingga owner bisa mengatur staf dan promo jam sepi, serta menyediakan dataset teks (intent, sentimen) untuk tim Gen AI.
**5 pertanyaan bisnis:** (1) Hari & jam paling ramai dan sepi? (2) Meja mana paling sering dipakai? (3) Rata-rata lama bermain? (4) Berapa persen giliran terlambat >10 menit? (5) Seberapa timpang keramaian (siang vs malam, akhir pekan vs hari kerja) dan kapan peluang promo? Jawaban: `docs/ds/analisis.md`.

## Isi & cara pakai
| Berkas | Fungsi | DS |
|---|---|---|
| `generate_dummy.py` | data dummy berlabel (+ data kotor sengaja) | DS-6 |
| `core.py` | assess, clean, KPI, filter | DS-2, DS-4 |
| `build_all.py` | jalankan semua: dummy → cleaning → analisis → forecast → verifikasi → cek data teks | semua |
| `forecast.py` | prediksi keramaian per jam (3 model dibandingkan) | DS-8 |
| `dashboard.py` | dasbor Streamlit: KPI, filter hari/meja/jam, unggah CSV, prediksi | DS-5 |
| `../app/ds_api.py` | endpoint JSON untuk halaman owner | DS-9 |
| `data/raw`, `data/clean` | data mentah & bersih (CSV UTF-8) | DS-4 |
Laporan: `docs/ds/` → `wrangling_log.md` (DS-2), `analisis.md` (DS-3), `verifikasi.md` (DS-4, U14), `forecast_report.md` (DS-8, U16), `text_data_check.md` + `data_dictionary.md` (DS-7).

## Format unggahan dasbor (DS-5)
CSV dengan kolom wajib: `session_id, tanggal (YYYY-MM-DD), jam_mulai (HH:MM atau HH.MM), meja (1-3), durasi_menit, jumlah_pemain, terlambat (0/1)`. Berkas valid memperbarui dasbor; kolom hilang / tidak ada baris valid → **ditolak dengan pesan** dan dasbor tetap memakai data bawaan.

## Menjalankan
```bash
pip install -r requirements.txt && pip install streamlit altair
python -m ds.build_all          # buat ulang data & laporan
streamlit run ds/dashboard.py   # dasbor di http://localhost:8501
```
