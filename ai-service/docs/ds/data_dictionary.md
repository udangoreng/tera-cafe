# Kamus data (DS-7) — semua data berlabel SIMULASI
**usage_clean.csv** (rekap sesi main): `session_id` ID unik sesi · `tanggal` YYYY-MM-DD · `jam_mulai` HH:MM (jam 10–23) · `meja` 1–3 · `durasi_menit` 5–360 · `jumlah_pemain` 1–12 · `terlambat` 1 = customer terlambat >10 menit saat gilirannya, 0 = tepat waktu · `sumber_data` = SIMULASI. Kolom turunan di memori: `jam`, `dow` (0=Senin), `hari`, `periode` (siang <17.00, malam ≥17.00).
**feedback_dummy.csv:** `tanggal`, `teks` (kritik saran dummy), `sentimen` (positif/negatif), `sumber_data`.
**data/intent.csv:** `text`, `label` ∈ {tanya_info, booking, feedback_keluhan, lainnya}. **data/sentiment.csv:** `text`, `label` ∈ {positif, negatif}. Keduanya dibuat dari template (`scripts/generate_data.py`), dibagi 80/20 stratified seed 42; holdout tulisan tangan di `data/eval/`.
**Fitur prediksi:** `jam`, `dow`, `weekend`, `lag7`/`lag14` (jumlah sesi jam yang sama 7/14 hari lalu); target `y` = jumlah sesi mulai per jam.
