# Data wrangling (DS-2) — DATA SIMULASI

**Gathering:** data dibuat `ds/generate_dummy.py` (seed 42) karena rekap asli owner belum tersedia; 10 Okt–18 Des 2026. Data kotor disisipkan sengaja agar tahap cleaning terdokumentasi.

## Assessing
```json
{
  "baris": 1656,
  "kolom_hilang": [],
  "nilai_kosong_per_kolom": {
    "durasi_menit": 12
  },
  "duplikat_session_id": 25,
  "meja_di_luar_1_3": 5,
  "durasi_tak_masuk_akal": 10
}
```
## Cleaning
```json
{
  "baris_awal": 1656,
  "duplikat_dibuang": 25,
  "kosong_atau_format_salah_dibuang": 15,
  "tidak_masuk_akal_dibuang": 18,
  "baris_akhir": 1598
}
```
Aturan: buang duplikat `session_id`; format jam `19.30`→`19:30`; buang baris kosong/format salah; buang meja ∉ {1,2,3}, durasi ∉ [5,360] menit, pemain ∉ [1,12], terlambat ∉ {0,1}, jam ∉ [10,23].
