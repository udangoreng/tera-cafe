# Hasil model intent

Seed 42. Data pengembangan 148 baris, data uji 38 baris (pembagian per template_id, tanpa kebocoran).
Jumlah per kelas (seluruh data): {'tanya_info': 48, 'feedback_keluhan': 43, 'booking': 37, 'di_luar_konteks': 34, 'sapaan': 24}

| Model | Hyperparameter terbaik | CV macro-F1 (bawaan) | CV macro-F1 (setelah penyetelan) | Macro-F1 data uji |
| --- | --- | --- | --- | --- |
| logreg | {'C': 1} | 0.677 | 0.677 (std 0.072) | 0.861 |
| linear_svc | {'C': 0.5} | 0.656 | 0.671 (std 0.053) | 0.919 |
| complement_nb | {'alpha': 0.5} | 0.678 | 0.680 (std 0.078) | 0.860 |

Model dipilih: **complement_nb** {'alpha': 0.5}, dipilih berdasarkan CV macro-F1 (bukan data uji).

Laporan per kelas pada data uji:

| Kelas | Precision | Recall | F1 | Support |
| --- | --- | --- | --- | --- |
| booking | 0.82 | 1.00 | 0.90 | 9 |
| di_luar_konteks | 1.00 | 0.67 | 0.80 | 6 |
| feedback_keluhan | 0.82 | 1.00 | 0.90 | 9 |
| sapaan | 1.00 | 0.75 | 0.86 | 4 |
| tanya_info | 0.89 | 0.80 | 0.84 | 10 |

Catatan: dataset kecil, dummy, dan dibuat dari template; skor tinggi belum berarti model sama baik pada kalimat customer nyata.
