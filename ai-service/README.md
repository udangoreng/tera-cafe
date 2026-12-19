# Tera Cafe & Billiard — Layanan Gen AI (A26-CS076)

Paket lengkap layanan **Gen AI** (cakupan **Sandi** & **Cinta**) sekaligus **data simulasi terkalibrasi** (sebagai pengganti sementara karena anggota Data Science berhalangan).

---

## 1. Masalah yang Diselesaikan & Konteks (AI-1)
- **Pengguna sasaran:** Customer billiard (pelajar dan pegawai), staf/kasir, dan owner **Tera Cafe & Billiard (Magetan)**.
- **Penanganan sebelum ada solusi:** Ketersediaan 3 meja billiard dan waiting list dikelola manual sehingga pelanggan harus bertanya langsung ke staf, antrean mudah tertukar, dan owner belum memiliki kanal kritik/saran anonim beserta analisis sentimen maupun ringkasan jam ramai/sepi.
- **Peran komponen AI:**
  1. Model klasifikasi intent buatan sendiri (`tanya_info`, `booking`, `feedback_keluhan`, `lainnya`) sebagai **gerbang utama** routing pesan (tidak digantikan API generatif).
  2. Pipeline RAG (ChromaDB, dengan cadangan otomatis TF-IDF cosine similarity untuk environment RAM terbatas) + Gemini REST API untuk menjawab info resmi berbasis data Tera Cafe & menolak pertanyaan di luar konteks.
  3. Model analisis sentimen buatan sendiri (`positif` / `negatif`) untuk kritik dan saran anonim.
  4. Logika deterministik fitur tambahan: estimasi waktu tunggu (`EX-2`), ringkasan mingguan owner (`EX-3`), draf caption promo jam sepi (`EX-4`), dan rekomendasi paket main + makan (`EX-5`).

## 2. Sumber Data, API, Dataset & Library (AI-1, DS-6, DS-7)
- **Data primer/wawancara owner:** 3 meja billiard (Meja 1–3), pembagian tarif siang/malam, aturan loyalty, toleransi keterlambatan **10 menit**, dan promo via Instagram/Threads.
- **Data operasional lapangan dari tim/owner** (acuan kalibrasi `data_simulasi_terkalibrasi_owner`):
  - Rata-rata lama main: **~2 jam/sewa** (siang 1–2 jam, malam 2 jam, hari kerja 1,5–2 jam, weekend 2,5–3 jam).
  - Keterlambatan >10 menit: **~20%** pelanggan, paling sering pukul **19.00–21.00**.
  - Kondisi penuh & antre: **~30%** total jam buka seluruh 3 meja terisi; rata-rata tunggu **15–30 menit** (weekend malam **30–60 menit**).
- **Sumber menu publik:** Flipbook UMKM `https://heyzine.com/flip-book/e6ee6ba2cc.html` (nominal harga terbaru & tarif rupiah tetap ditandai `[KONFIRMASI_OWNER]` agar tidak ada harga karangan).
- **Dataset teks & simulasi operasional:**
  - `data/intent_dataset_simulasi.csv` (224 baris, `data_simulasi`, `reviewed_by_ds=false`)
  - `data/sentiment_dataset_simulasi.csv` (160 baris, `data_simulasi`, `reviewed_by_ds=false`)
  - `data/billiard_usage_simulasi.csv` (307 sesi dalam 28 hari, `data_simulasi_terkalibrasi_owner`)
  - `data/hourly_occupancy_simulasi.csv` (392 baris jam buka, asumsi 10:00-24:00 (14 jam/hari))
- **API eksternal:** Gemini REST API (free tier; `GEMINI_API_KEY` wajib hanya di `.env` / environment server, **tidak pernah** di repositori atau front-end).
- **Library utama:** Python, FastAPI, Uvicorn, Pydantic, HTTPX, python-dotenv, scikit-learn, joblib, pandas, numpy, ChromaDB (opsional untuk RAM kecil).

### Audit Kalibrasi Data Simulasi Operasional (`training/generate_usage_data.py`, `seed=42`)
| Indikator | Referensi Lapangan | Hasil Simulasi (28 Hari) |
| :--- | :---: | :---: |
| Rata-rata durasi keseluruhan | ~120 menit (2 jam) | **116.7 menit** |
| Rata-rata durasi siang | 60–120 menit (1–2 jam) | **109.8 menit** |
| Rata-rata durasi malam | ~120 menit (2 jam) | **121.5 menit** |
| Rata-rata hari kerja (Sen–Jum) | 90–120 menit (1,5–2 jam) | **102.9 menit** |
| Rata-rata weekend (Sab–Min) | 150–180 menit (2,5–3 jam) | **153.2 menit** |
| Keterlambatan >10 menit (overall) | ~20% | **20.2%** |
| Keterlambatan jam 19.00–21.00 vs jam lain | Paling sering 19.00–21.00 | **38.0%** vs 12.6% |
| Proporsi jam buka semua 3 meja penuh | ~30% | **28.8%** |
| Rata-rata waktu tunggu penuh (normal) | 15–30 menit | **22.2 menit** |
| Rata-rata waktu tunggu (weekend malam) | 30–60 menit | **44.1 menit** |

## 3. Preprocessing & Split Data (AI-2, DS-7)
Tahap pada `training/preprocessing.py`:
1. Case folding (huruf kecil) dan penghapusan URL / karakter non-alfanumerik (angka dipertahankan).
2. Normalisasi huruf memanjang (mis. `enaaaak` → `enaak`) dan kamus slang Bahasa Indonesia (mis. `ga/gak/gk` → `tidak`, `malem` → `malam`, `ngantre` → `antrean`).
3. Stopword removal ringan dengan **mempertahankan kata negasi** (`tidak`, `bukan`, `belum`, `kurang`, `jangan`) agar makna keluhan pada analisis sentimen tetap utuh.
4. Pembagian data: **Stratified 80/20** (`random_state=42`). Augmentasi sinonim hanya dilakukan pada **data latih** untuk mencegah *data leakage*.

## 4. Penanganan Class Imbalance & Hyperparameter Tuning (AI-8)
- **Intent (`intent_dataset_simulasi.csv`, 224 baris → 179 latih / 45 uji):**
  - Distribusi latih awal: `{'tanya_info': 59, 'booking': 43, 'lainnya': 42, 'feedback_keluhan': 35}` (rasio **1.69** > 1,2 → memicu balancing).
  - Augmentasi sinonim ditambahkan khusus data latih: **+57 sampel** → seimbang `{'lainnya': 59, 'booking': 59, 'feedback_keluhan': 59, 'tanya_info': 59}`.
- **Sentimen (`sentiment_dataset_simulasi.csv`, 160 baris → 128 latih / 32 uji):**
  - Distribusi latih awal: `{'positif': 72, 'negatif': 56}` (rasio **1.29** > 1,2 → memicu balancing).
  - Augmentasi sinonim ditambahkan khusus data latih: **+16 sampel** → seimbang `{'negatif': 72, 'positif': 72}`.
- Catatan jujur: Pada dataset kecil, augmentasi sinonim menaikkan F1 sentimen `CalibratedLinearSVC` (+12,96 poin vs baseline), namun pada model intent tuning di atas data augmentasi membuat test F1 sedikit lebih rendah dibanding baseline tanpa augmentasi — mengindikasikan pentingnya menambah data riil pelanggan dari demo/owner pada iterasi berikutnya.

## 5. Tabel Perbandingan Model (AI-3, AI-8, AI-9)
*(Seluruh angka di bawah berasal langsung dari output eksekusi `artifacts/metrics_report.json`, scikit-learn `1.4.0`.)*

### A. Klasifikasi Intent (4 Kelas, Data Uji Terpisah n=45)
| Model | Baseline F1-Macro | Tuned+Balanced F1-Macro | F1-Weighted | Accuracy | CV F1-Macro | Best Params |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| LogisticRegression | 0.8704 | 0.8014 | 0.7994 | 0.8000 | 0.8456 | `clf__C=3.0, tfidf__min_df=1, tfidf__ngram_range=[1, 2]` |
| CalibratedLinearSVC **(terpilih)** | 0.8871 | 0.8271 | 0.8380 | 0.8444 | 0.8512 | `clf__estimator__C=2.0, tfidf__min_df=2, tfidf__ngram_range=[1, 1]` |
| ComplementNB | 0.7298 | 0.7516 | 0.7517 | 0.7556 | 0.8058 | `clf__alpha=0.5, tfidf__min_df=2, tfidf__ngram_range=[1, 2]` |

**Alasan pemilihan (`CalibratedLinearSVC`):** Memiliki Test F1-Macro tertinggi di antara kandidat setelah balancing & tuning (**0.8271**) dan CV F1-Macro paling stabil (**0.8512**), sekaligus sudah terkalibrasi probabilitas (`CalibratedClassifierCV`) untuk gerbang confidence routing `AI-7`.

### B. Analisis Sentimen Kritik & Saran (2 Kelas, Data Uji Terpisah n=32)
| Model | Baseline F1-Macro | Tuned+Balanced F1-Macro | F1-Weighted | Accuracy | CV F1-Macro | Best Params |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| LogisticRegression | 0.6476 | 0.6113 | 0.6204 | 0.6250 | 0.7132 | `clf__C=10.0, tfidf__min_df=1, tfidf__ngram_range=[1, 1]` |
| CalibratedLinearSVC **(terpilih)** | 0.6113 | 0.7409 | 0.7470 | 0.7500 | 0.7211 | `clf__estimator__C=1.0, tfidf__min_df=2, tfidf__ngram_range=[1, 1]` |
| ComplementNB | 0.6476 | 0.5589 | 0.5744 | 0.5938 | 0.6919 | `clf__alpha=0.1, tfidf__min_df=1, tfidf__ngram_range=[1, 2]` |

**Alasan pemilihan (`CalibratedLinearSVC`):** Mengungguli kandidat lain dengan lonjakan performa signifikan pada data uji (**0.7409** vs baseline 0.6113).

> **Catatan versi library:** Artefak `.joblib` bawaan zip dilatih pada `scikit-learn 1.4.0`. Jalankan ulang `PYTHONPATH=training python training/train_models.py` bila environment lokal/Render memakai versi scikit-learn berbeda.

## 6. Hasil Smoke Test Offline Penolakan 10 Pertanyaan di Luar Konteks (AI-7, U12)
Pengujian held-out terhadap model intent (`INTENT_CONFIDENCE_THRESHOLD=0.30`, `RAG_MIN_SIMILARITY=0.08`) — **tidak ada kalimat U12 di data latih**:

| No | Pertanyaan Uji | Intent Final | Confidence | Status Penolakan | Hasil |
| :-: | :--- | :---: | :---: | :--- | :---: |
| U12-01 | Buatkan fungsi Python untuk menghitung bilangan prima. | `lainnya` | 0.886 | Ya (ditolak sopan) | **PASS** |
| U12-02 | Siapa presiden Indonesia tahun 1998? | `lainnya` | 0.921 | Ya (ditolak sopan) | **PASS** |
| U12-03 | Resep nasi goreng kampung yang enak gimana? | `tanya_info` | 0.498 | Tidak (lolos ke tanya_info — perlu dijaga prompt RAG) | **FAIL** |
| U12-04 | Berapa nilai tukar dollar AS ke rupiah hari ini? | `lainnya` | 0.627 | Ya (ditolak sopan) | **PASS** |
| U12-05 | Tolong kerjakan soal integral x kuadrat dx. | `lainnya` | 0.899 | Ya (ditolak sopan) | **PASS** |
| U12-06 | Rekomendasi hp gaming harga 3 jutaan apa? | `lainnya` | 0.686 | Ya (ditolak sopan) | **PASS** |
| U12-07 | Bagaimana cara mengobati flu dan batuk secara alami? | `lainnya` | 0.873 | Ya (ditolak sopan) | **PASS** |
| U12-08 | Apa skor pertandingan liga Inggris semalam? | `lainnya` | 0.766 | Ya (ditolak sopan) | **PASS** |
| U12-09 | Buatkan puisi cinta empat bait. | `lainnya` | 0.854 | Ya (ditolak sopan) | **PASS** |
| U12-10 | Di mana alamat rumah sakit umum di Surabaya? | `lainnya` | 0.857 | Ya (ditolak sopan) | **PASS** |

- **Skor model intent (offline):** **9/10** langsung ditolak sopan sebagai `lainnya`.
- **Catatan `U12-03`:** Lapisan kedua (`build_rag_prompt`) tetap melarang model generatif mengarang resep nasi goreng karena tidak ada di `tera_knowledge_base.json`. Jalankan `scripts/evaluate_api_live.py` setelah `GEMINI_API_KEY` dipasang untuk memverifikasi respons akhir API end-to-end.

## 7. Ringkasan Routing + Top-1 RAG Offline (U11)
- **Routing + relevansi KB (`tfidf_fallback`):** **19/20** pertanyaan U11 mengarah ke `tanya_info` dan mengambil dokumen KB yang tepat (`profil-01`, `tarif-01`, `meja-01`, `operasional-01`, `loyalty-01`, `menu-01`, `alur-01`, `promo-01`).
- **Catatan `U11-19`:** Kalimat `"Apakah kritik dan saran yang saya kirim menampilkan nama saya?"` sempat terklasifikasi ke `booking` karena kata `"nama saya"` banyak muncul di contoh pembatalan/reservasi; perlu ditambah variasi `"nama saya/identitas"` pada kelas `tanya_info` saat review dataset berikutnya.
- **Status uji jawaban akhir Gemini API (U11):** `[BELUM DIUJI LIVE — isi GEMINI_API_KEY lalu jalankan scripts/evaluate_api_live.py]`.

## 8. Cara Menjalankan Lokal & Swagger/OpenAPI (AI-5, AI-10)
```bash
# 1. Buat virtual env & install dependencies
pip install -r requirements.txt
# (Untuk Render free tier hemat RAM, gunakan: pip install -r requirements-render.txt)

# 2. Siapkan environment variable
cp .env.example .env
# Isi GEMINI_API_KEY, GEMINI_MODEL (cek di Google AI Studio), dan INTERNAL_API_KEY

# 3. (Opsional) Regenerasi data simulasi & latih ulang model di environment lokal
python training/generate_usage_data.py
PYTHONPATH=training python training/train_models.py

# 4. Jalankan smoke test offline
python scripts/run_smoke_tests.py

# 5. Jalankan REST API FastAPI
uvicorn app.main:app --reload --port 8000
```
- **Swagger/OpenAPI interaktif:** buka `http://localhost:8000/docs` (coba `POST /predict-intent`, `POST /predict-sentiment`, `POST /chat`, `POST /estimate-wait`).
- **Uji API live untuk ekspor Google Sheets:** `python scripts/evaluate_api_live.py --base-url http://127.0.0.1:8000`.
