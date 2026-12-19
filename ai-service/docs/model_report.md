# Laporan Model (dihasilkan otomatis oleh training/train.py)

> Catatan: data latih = dataset DUMMY berbasis template, sehingga skor test split cenderung tinggi (template bocor lintas split). Gunakan kolom **holdout** (kalimat tulisan tangan) sebagai gambaran yang lebih realistis.


## intent
Distribusi kelas: `{'tanya_info': 300, 'booking': 230, 'feedback_keluhan': 170, 'lainnya': 130}`


**baseline (tanpa penanganan imbalance)**

| Model | CV F1 | Test F1 | Holdout F1 |
|---|---|---|---|
| MultinomialNB | 0.9792 | 0.9847 | 0.8246 |
| LogisticRegression | 0.9869 | 0.9859 | 0.8478 |
| LinearSVC_calibrated | 0.9944 | 1.0 | 0.7937 |

**class_weight + augmentasi**

| Model | CV F1 | Test F1 | Holdout F1 |
|---|---|---|---|
| MultinomialNB | 0.9917 | 0.9847 | 0.8246 |
| LogisticRegression | 1.0 | 1.0 | 0.8223 |
| LinearSVC_calibrated | 0.9988 | 1.0 | 0.7937 |

Model terpilih: **LogisticRegression** (CV F1-macro tertinggi (tie-break: F1 holdout tulisan tangan))

## sentiment
Distribusi kelas: `{'positif': 160, 'negatif': 160}`


**standar**

| Model | CV F1 | Test F1 | Holdout F1 |
|---|---|---|---|
| MultinomialNB | 0.9727 | 0.9844 | 0.9373 |
| LogisticRegression | 0.9845 | 1.0 | 0.873 |
| LinearSVC_calibrated | 0.9922 | 1.0 | 0.875 |

Model terpilih: **LinearSVC_calibrated** (CV F1-macro tertinggi (tie-break: F1 holdout tulisan tangan))