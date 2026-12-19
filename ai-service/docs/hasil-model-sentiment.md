# Hasil model sentiment

Seed 42. Data pengembangan 102 baris, data uji 26 baris (pembagian per template_id, tanpa kebocoran).
Jumlah per kelas (seluruh data): {'positif': 64, 'negatif': 64}

| Model | Hyperparameter terbaik | CV macro-F1 (bawaan) | CV macro-F1 (setelah penyetelan) | Macro-F1 data uji |
| --- | --- | --- | --- | --- |
| logreg | {'C': 100} | 0.674 | 0.725 (std 0.116) | 0.805 |
| linear_svc | {'C': 2} | 0.706 | 0.716 (std 0.108) | 0.805 |
| complement_nb | {'alpha': 0.5} | 0.673 | 0.673 (std 0.090) | 0.727 |

Model dipilih: **logreg** {'C': 100}, dipilih berdasarkan CV macro-F1 (bukan data uji).

Laporan per kelas pada data uji:

| Kelas | Precision | Recall | F1 | Support |
| --- | --- | --- | --- | --- |
| negatif | 1.00 | 0.64 | 0.78 | 14 |
| positif | 0.71 | 1.00 | 0.83 | 12 |

Catatan: dataset kecil, dummy, dan dibuat dari template; skor tinggi belum berarti model sama baik pada kalimat customer nyata.
