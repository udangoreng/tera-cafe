# Format dan Aturan Dataset Intent dan Sentimen (draf minggu 1)

Draf ini diusulkan tim Gen AI untuk disepakati dengan Data Science (Rafid). Alur kerja: tim Gen AI menulis contoh kalimat, Data Science mereview, memberi label akhir, memeriksa kualitas, lalu menyerahkan dataset secara resmi ke tim Gen AI.

## Status data

Seluruh data awal adalah **data dummy buatan tim**. Setiap berkas dan setiap baris diberi label `synthetic = true`. Data ini tidak boleh disajikan sebagai data operasional nyata Tera Cafe. Sumber dan cara pembuatan: kalimat ditulis tim berdasarkan hasil wawancara dan menu Tera Cafe, tanpa data pribadi customer.

## Dataset intent (`intent.csv`)

| Kolom | Isi |
| --- | --- |
| `id` | Nomor unik baris |
| `text` | Kalimat customer (maksimal 500 karakter) |
| `intent` | Salah satu dari lima label di bawah |
| `template_id` | Kelompok kalimat yang berasal dari ide yang sama (parafrase) |
| `synthetic` | `true` untuk data dummy |
| `notes` | Catatan reviewer (opsional) |

| Label | Arti | Contoh |
| --- | --- | --- |
| `tanya_info` | Menu, tarif, aturan, jam buka, loyalty | "Tarif meja 2 kalau malam berapa?" |
| `booking` | Ingin booking, waiting list, cek giliran | "Mau booking meja jam 8 malam untuk 4 orang" |
| `feedback_keluhan` | Keluhan, saran, atau pujian | "Stik di meja 3 banyak yang rusak" |
| `sapaan` | Salam pembuka | "Halo kak" |
| `di_luar_konteks` | Tidak terkait Tera Cafe | "Siapa presiden Indonesia?" |

## Dataset sentimen (`sentiment.csv`)

Kolom: `id`, `text`, `sentiment` (`positif` atau `negatif`), `template_id`, `synthetic`, `notes`. Contoh: "Meja bersih dan stafnya ramah" (positif); "Antrean lama dan kursi kotor" (negatif).

## Aturan penulisan dan pelabelan

- Gunakan bahasa sehari-hari customer: tidak baku, singkatan, dan salah ketik wajar.
- Satu kalimat memiliki satu label. Kalimat ambigu ditulis ulang atau dibuang.
- Variasikan panjang dan gaya kalimat; jangan hanya mengganti satu kata.
- Jangan memuat nama, nomor telepon, atau data pribadi.

## Jumlah dan keseimbangan (usulan)

- Intent: minimal sekitar 40 kalimat per label. Sentimen: minimal sekitar 60 kalimat per label.
- Jumlah antarkelas dijaga seimbang. Jika tidak seimbang, penanganannya (misalnya augmentasi) dicatat di README.
- Angka ini usulan awal; bahas dengan Data Science dan mentor.

## Pembagian data (mencegah kebocoran)

- Pembagian latih, validasi, dan uji: 70%, 15%, 15%, berstrata per label, dengan seed tetap (misalnya 42).
- Kalimat dengan `template_id` yang sama harus masuk ke bagian yang sama, sehingga parafrase tidak bocor ke data uji.
- Data uji tidak dipakai untuk memilih model atau menyetel hyperparameter.

## Serah terima

Dataset diserahkan dalam folder `data/` dengan nama `intent.csv`, `sentiment.csv`, dan `kamus-data.md` (penjelasan kolom, label, dan cara pembuatan data), beserta catatan versi dan tanggal.
