# Tera Cafe AI Service

Layanan AI untuk asisten chat Tera Cafe & Billiard (Capstone Asah 2026). Layanan ini dipanggil oleh back-end Express, bukan langsung dari front-end, sehingga kunci dan URL layanan tetap aman di sisi server.

## 1. Masalah yang diselesaikan

Tera Cafe mengelola ketersediaan meja billiard dan daftar tunggu secara manual. Customer harus bertanya langsung ke staf, dan pertanyaan yang sama (menu, tarif, aturan, booking) terus berulang. Layanan AI di repositori ini membantu dengan:

- mengelompokkan pesan customer ke dalam jenis (intent) agar diarahkan ke alur yang tepat,
- menilai sentimen kritik dan saran anonim agar owner cepat memahami masukan,
- menjawab pertanyaan menu, tarif, dan aturan dari data Tera Cafe.

## 2. Pengguna sasaran

- Customer billiard Tera Cafe (pelajar, mahasiswa, dan pegawai) yang bertanya lewat website.
- Owner yang membaca kritik saran.
- Staf/kasir yang menerima pesan keluhan yang diteruskan.

## 3. Penanganan masalah sebelum ada solusi

Customer bertanya langsung ke kasir atau staf di lokasi. Pengelolaan meja dan daftar tunggu dicatat manual oleh staf, dan Tera Cafe belum memiliki kanal masukan anonim yang terstruktur. (Sumber: wawancara dengan owner, 12 Oktober 2026.)

## 4. Alur dan komponen

1. Back-end Express mengirim pesan customer ke `POST /ask`.
2. **Model intent** (buatan sendiri, scikit-learn) menentukan jenis pesan.
3. Pertanyaan info (menu, tarif, aturan) dicari ke basis pengetahuan `data/knowledge/tera_cafe.md`, lalu dijawab:
   - lewat **API model generatif proprietary** (Gemini) dengan prompt terstruktur (template dan few-shot), bila `GEMINI_API_KEY` dan `GEMINI_MODEL` diisi;
   - bila API tidak aktif, lambat, atau kuota habis, kembali ke teks dokumen (`answer_source: retrieved`) sehingga aplikasi tetap bisa dipakai.
4. Pesan booking diarahkan ke fitur booking, feedback/keluhan diteruskan ke owner, sapaan dibalas, dan pertanyaan di luar konteks ditolak dengan sopan.
5. **Model sentimen** (buatan sendiri) dipakai pada `POST /sentiment`.

| Endpoint | Fungsi |
| --- | --- |
| `GET /health` | Cek layanan dan versi model |
| `POST /predict-intent` | Klasifikasi intent |
| `POST /sentiment` | Sentimen positif/negatif |
| `POST /ask` | Jawab atau arahkan pesan customer |

Kontrak lengkap: `docs/kontrak-api.md`. Swagger interaktif: `/docs`.

## 5. Struktur proyek

```
app/            layanan FastAPI (main, schemas, preprocess, modelstore, retriever, generation, stub)
training/       skrip pelatihan dan perbandingan model
scripts/        skrip evaluasi asisten
data/           dataset (intent.csv, sentiment.csv), basis pengetahuan, data uji
models/         model terlatih (.joblib) dan metrik (.json)
docs/           kontrak API, format dataset, hasil model dan hasil uji
tests/          pengujian otomatis
```

## 6. Cara menjalankan

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # lalu isi AI_SERVICE_KEY
uvicorn app.main:app --reload --env-file .env
```

Aplikasi tidak membaca `.env` sendiri, jadi `--env-file .env` wajib agar kunci terpakai. Tanpa `AI_SERVICE_KEY`, pemeriksaan kunci dilewati (hanya untuk pengembangan lokal).

Contoh uji cepat:

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" -H "X-API-Key: <isi sesuai .env>" \
  -d '{"text": "Tarif meja 1 siang berapa?"}'
```

Pengujian otomatis: `python -m pytest`.

Melatih ulang model (disarankan bila versi Python atau scikit-learn berbeda dari yang dipakai file `.joblib`):

```bash
python -m training.train --task intent
python -m training.train --task sentiment
python -m scripts.evaluate_assistant
```

## 7. Data dan preprocessing

- Dataset intent (`data/intent.csv`) dan sentimen (`data/sentiment.csv`) adalah **data dummy buatan tim** (kolom `synthetic = true`), ditulis berdasarkan hasil wawancara dan menu Tera Cafe tanpa data pribadi customer. Aturan format: `docs/format-dataset.md`.
- Preprocessing teks (`app/preprocess.py`, dipakai sama persis saat pelatihan dan layanan): huruf kecil, pengurangan huruf berulang, pembersihan tanda baca, normalisasi kata tidak baku (misalnya "gak" menjadi "tidak"), lalu fitur TF-IDF kata (1-2 gram) dan karakter (2-5 gram).
- Pembagian data dikelompokkan per `template_id` (kalimat parafrase tidak terpisah ke latih dan uji), seed tetap 42, dan jumlah per kelas diperiksa. Penyeimbangan memakai `class_weight="balanced"`.

## 8. Model, perbandingan, dan hasil

Tiga keluarga model dibandingkan dengan metrik yang sama (macro-F1), hyperparameter disetel lewat validasi silang, dan model dipilih berdasarkan validasi silang (bukan data uji). Tabel lengkap, hyperparameter, dan laporan per kelas ada di:

- `docs/hasil-model-intent.md`
- `docs/hasil-model-sentiment.md`

Hasil uji asisten (20 pertanyaan menu, tarif, aturan dan 12 pertanyaan di luar konteks): `docs/hasil-uji-asisten.md`.

Keterbatasan: data kecil, dummy, dan dibuat dari template, sehingga skor belum menggambarkan performa pada kalimat customer nyata. Pada uji di luar konteks, sebagian pertanyaan yang mengandung kata seperti "berapa" atau "cek" masih salah diarahkan; penambahan data di luar konteks adalah langkah perbaikan berikutnya.

## 9. Sumber data, API, dataset, dan library

| Item | Jenis | Keterangan |
| --- | --- | --- |
| Wawancara owner Tera Cafe (12 Oktober 2026) | Data | Jumlah meja, tarif siang/malam, aturan loyalty, toleransi 10 menit, alamat |
| Menu Tera Cafe (flipbook): https://heyzine.com/flip-book/e6ee6ba2cc.html | Data | Tautan menu; isi menu dikonfirmasi ke owner |
| `data/intent.csv`, `data/sentiment.csv` | Data dummy | Dibuat tim |
| `data/knowledge/tera_cafe.md` | Basis pengetahuan | Dari wawancara; hal yang belum diketahui ditandai belum tersedia |
| Gemini API (Google) | API proprietary | Menyusun jawaban; kunci lewat variabel lingkungan |
| FastAPI, Uvicorn, Pydantic, httpx | Library | Layanan API |
| scikit-learn, pandas, numpy, joblib | Library | Pelatihan dan penyajian model |
| pytest | Library | Pengujian |

Perbarui tabel ini setiap kali ada item baru. Embedding dan vector database (ChromaDB) belum dipakai; pencarian saat ini memakai TF-IDF (`app/retriever.py`).

## 10. Batasan dan keamanan

- Tidak ada kunci akses, token, atau data pribadi di repositori. Gunakan `.env` (sudah diabaikan Git).
- Model utama dilatih sendiri: tidak memakai model siap pakai sebagai model utama, tanpa AutoML, dan tanpa fork repositori AI milik orang lain. API generatif hanya dipakai untuk menyusun jawaban, bukan pengganti model intent dan sentimen.
- Layanan generatif memakai free tier sehingga dapat lambat atau mencapai batas kuota; layanan otomatis kembali ke jawaban dari dokumen.

## 11. Deploy (Render, free tier)

- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables: `AI_SERVICE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL` (isi dengan nama model yang tersedia di akun Gemini tim).
- Setelah online, cek `GET /health` dan salin URL-nya ke tim Full-Stack.
