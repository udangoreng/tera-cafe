# Model prediksi keramaian per jam (DS-8) — DATA SIMULASI
Target: jumlah sesi mulai per jam (jam 10–23). Fitur: jam, hari, akhir pekan, lag 7 & 14 hari (hanya data masa lalu).
**Pembagian data berdasarkan waktu:** latih sebelum 14 hari terakhir, uji pada 14 hari terakhir → tidak ada kebocoran.

| Model | MAE (sesi/jam) | RMSE |
|---|---|---|
| Baseline (sama dgn minggu lalu) | 1.281 | 1.774 |
| Ridge | 0.943 | 1.254 |
| RandomForest | 0.967 | 1.297 |

Model terpilih (MAE terendah dari model terlatih): **Ridge**, lalu dilatih ulang pada seluruh data.
Pengaruh fitur (RandomForest): {'jam': 0.53, 'dow': 0.181, 'weekend': 0.012, 'lag7': 0.181, 'lag14': 0.095}.
Slot sepi 7 hari ke depan: ['Selasa 11.00-13.00', 'Rabu 10.00-12.00', 'Kamis 10.00-12.00'].
Keterbatasan: Data simulasi, pola mengikuti asumsi pembuat data. Hanya ±10 minggu data; tanpa libur/event/cuaca. Memprediksi jumlah sesi mulai per jam, bukan kapasitas meja.
