# Analisis & rekomendasi (DS-3) — DATA SIMULASI
> Seluruh angka dari data dummy berlabel SIMULASI (70 hari, 1598 sesi). Bukan kondisi operasional nyata; ganti dengan rekap owner lalu jalankan ulang `python -m ds.build_all`.

**Proses:** data bersih (lihat `wrangling_log.md`) → agregasi jumlah sesi per hari/jam (dibagi jumlah hari agar adil) → ringkasan.

**1. Hari & jam paling ramai/sepi?** Hari ramai **Sabtu**, sepi **Selasa**. Rata-rata sesi/hari: {'Senin': 19.0, 'Selasa': 16.8, 'Rabu': 17.1, 'Kamis': 17.2, 'Jumat': 26.9, 'Sabtu': 33.9, 'Minggu': 28.9}.
Jam paling ramai: 21.00 (3.37), 20.00 (3.01), 19.00 (2.93); paling sepi: 11.00 (0.51), 10.00 (0.57), 13.00 (0.6) (rata-rata sesi per jam per hari).
**2. Meja paling sering dipakai?** Meja 1. Jumlah sesi per meja: {'Meja 1': 706, 'Meja 2': 515, 'Meja 3': 377}.
**3. Rata-rata lama bermain?** 69.0 menit (siang 67.8, malam 69.5).
**4. Persen giliran terlambat (>10 menit)?** 9.5% (siang 8.5%, malam 9.9%).
**5. Seberapa timpang keramaian?** 76% sesi terjadi malam (≥17.00); akhir pekan rata-rata 31.4 sesi/hari vs hari kerja 19.4.

## Rekomendasi (didukung angka di atas)
- **Promo jam sepi** pada 11.00, 10.00, 13.00 (≈0.51–0.6 sesi/jam) lewat Instagram/Threads → gunakan fitur draf caption (EX-4).
- **Siagakan staf** pada 21.00, 20.00, 19.00 dan hari Sabtu, saat antrean paling mungkin terbentuk.
- **Toleransi 10 menit** masih wajar (9.5%); notifikasi giliran (EX-6) membantu menurunkannya.
- Pemakaian meja tidak merata ({'Meja 1': 706, 'Meja 2': 515, 'Meja 3': 377}): tawarkan meja yang kurang terpakai saat meja favorit penuh.
