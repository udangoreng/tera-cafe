# Pemeriksaan dataset teks (DS-7)

## intent
- Distribusi: `{'tanya_info': 300, 'booking': 230, 'feedback_keluhan': 170, 'lainnya': 130}`
- Duplikat setelah normalisasi: 3
- Teks sama berlabel beda (konflik): 0
- Split 80/20 stratified seed 42: teks uji identik dengan teks latih = **2/166**

## sentiment
- Distribusi: `{'positif': 160, 'negatif': 160}`
- Duplikat setelah normalisasi: 1
- Teks sama berlabel beda (konflik): 0
- Split 80/20 stratified seed 42: teks uji identik dengan teks latih = **0/64**

Catatan: data dibuat dari template sehingga kalimat mirip lintas split; gunakan holdout tulisan tangan `data/eval/*.csv` untuk estimasi realistis. Format serah-terima: CSV UTF-8, kolom `text,label`; label intent ∈ {tanya_info, booking, feedback_keluhan, lainnya}; sentimen ∈ {positif, negatif}.
