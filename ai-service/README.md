# Tera Cafe & Billiard — AI Service (A26-CS076)

Layanan AI (Python/FastAPI) untuk website Tera Cafe & Billiard: klasifikasi intent, analisis sentimen, asisten chat (RAG + Gemini), rekomendasi paket main & makan, ringkasan mingguan, dan draf caption promo.

---
## 1. Masalah yang diselesaikan (AI-1)
- **Pengguna sasaran:** customer billiard (pelajar, pegawai), staf/kasir, owner.
- **Masalah:** customer harus tanya langsung ke staf soal menu/tarif/aturan, pesan masuk bercampur (tanya info, booking, keluhan), owner belum punya kanal masukan terolah.
- **Penanganan sebelum ada solusi:** tanya manual ke staf/kasir, tanpa kepastian dan menambah beban kerja staf.
- **Solusi:** model intent mengelompokkan pesan (`tanya_info`, `booking`, `feedback_keluhan`, `lainnya`) → dijawab (RAG), diarahkan ke booking, diteruskan ke owner, atau ditolak sopan. Model sentimen menilai kritik saran (positif/negatif).

## 2. Sumber data, API, dataset, library
| Jenis | Sumber |
|---|---|
| Dataset intent & sentimen | **Data dummy berlabel (simulasi)** dibuat tim lewat `scripts/generate_data.py` (template + variasi). Bukan data operasional nyata. |
| Holdout evaluasi | `data/eval/*.csv` kalimat tulisan tangan tim (bukan dari template) |
| Knowledge base RAG | `data/knowledge/tera_data.json` — **DUMMY, WAJIB diganti dengan data asli owner** (wawancara + flipbook menu https://heyzine.com/flipbook/e6ee6ba2cc.html) |
| API generatif proprietary | Groq API (model Llama, kompatibel OpenAI) — Gemini juga didukung lewat `GEMINI_API_KEY` |
| Model embedding | MiniLM ONNX bawaan ChromaDB (open-source) |
| Library | FastAPI, Uvicorn, scikit-learn, pandas, joblib, ChromaDB, requests, python-dotenv, pytest |

Model intent & sentimen **dilatih sendiri** (TF-IDF word+char n-gram → NB / Logistic Regression / LinearSVC), tanpa AutoML dan tanpa model siap pakai. Model Gemini hanya menyusun jawaban; model intent tetap model utama.

## 3. Struktur
```
app/ (main.py, nlp.py, rag.py, llm.py, packages.py, schemas.py, config.py)
data/ (intent.csv, sentiment.csv, eval/, knowledge/tera_data.json)
training/train.py     scripts/generate_data.py, eval_oos.py
ds/ (Data Science: core, forecast, dashboard, build_all, data/)   tests/ (test_api, test_ds)   models/ (diisi hasil training)   docs/ (laporan otomatis)
render.yaml  requirements.txt  .env.example
```

---
## 4. LANGKAH EKSEKUSI (urut, sampai terintegrasi)

### Langkah A — Model sudah terlatih (tidak perlu training)
`models/intent.joblib` dan `models/sentiment.joblib` sudah ada di zip, dilatih dengan scikit-learn 1.9.1 (sudah dipin di `requirements.txt`; jangan ubah versinya). Retrain (opsional, mis. setelah data owner masuk): `python -m training.train` — hasil menimpa `models/` dan `docs/model_report.md`.

### Langkah A2 — Jalankan & tes lokal
```bash
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # isi GROQ_API_KEY dan SERVICE_API_KEY
uvicorn app.main:app --reload --port 8000
```
- Swagger: http://localhost:8000/docs (bisa coba `POST /predict-intent`) → AI-10
- Tes otomatis (tanpa API key, mode cadangan): `pytest -q`
- Uji 10 pertanyaan di luar konteks: `python -m scripts.eval_oos` → `docs/oos_result.md` (AI-7, U12)
- Dapatkan Gemini API key gratis di https://aistudio.google.com/apikey

### Langkah C — Push ke GitHub (repo terpisah atau folder `ai-service/` di monorepo)
- **Commit `models/*.joblib`** (kecil, dibutuhkan Render). `.env` sudah di `.gitignore`. Periksa tidak ada API key di riwayat commit (FS-4).

### Langkah D — Deploy di Render (free tier)
1. render.com → **New > Web Service** → pilih repo (kalau monorepo, set *Root Directory* = `ai-service`).
2. Runtime Python. Build: `pip install -r requirements.txt`. Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. (atau pakai Blueprint dari `render.yaml`)
3. Environment: `PYTHON_VERSION=3.12.3`, `GEMINI_API_KEY`, `SERVICE_API_KEY` (string acak panjang), `GEMINI_MODEL=gemini-2.5-flash`, `USE_CHROMA=true`.
4. Tunggu live → cek `https://<nama>.onrender.com/health` dan `/docs`.
5. **Jika out-of-memory (free tier 512 MB):** set `USE_CHROMA=false` (RAG otomatis pakai TF-IDF). Lalu sebutkan di README bahwa ChromaDB dipakai saat lokal.
6. Free tier tidur setelah idle: akses pertama lambat (~30–60 dtk). Sebelum demo, buka `/health` 2 menit sebelumnya.

### Langkah E — Integrasi dengan back-end Express (tim Full-Stack)
Env di back-end Express (Render/lokal), **bukan di front-end**:
```
AI_SERVICE_URL=https://<nama>.onrender.com
AI_SERVICE_KEY=<sama dengan SERVICE_API_KEY>
```
Contoh route `/api/v1/chat` (front-end hanya memanggil back-end, FS-8):
```js
const axios = require("axios");
const ai = axios.create({ baseURL: process.env.AI_SERVICE_URL, timeout: 20000, headers: { "x-api-key": process.env.AI_SERVICE_KEY } });

router.post("/chat", async (req, res) => {
  const { error, value } = Joi.object({ message: Joi.string().min(1).max(500).required() }).validate(req.body);
  if (error) return res.status(400).json({ message: "Pesan tidak valid" });
  try {
    const { data } = await ai.post("/chat", { message: value.message, history: req.body.history || [] });
    await db.query("INSERT INTO chat_history(message,reply,intent,confidence,action) VALUES($1,$2,$3,$4,$5)",
      [value.message, data.reply, data.intent, data.confidence, data.action]);          // FS-6
    res.json(data);
  } catch (e) {
    res.status(503).json({ message: "Asisten sedang tidak tersedia, silakan tanya staf." }); // FS-7
  }
});
```
Alur kritik saran: simpan feedback dulu → panggil `/predict-sentiment` → simpan label (jika AI gagal, simpan tanpa label, jangan gagalkan submit).
Front-end membaca field `action`: `booking` → arahkan ke halaman meja; `forward_owner` → feedback masuk panel owner; `refused` → tampilkan balasan biasa; `package` → hasil rekomendasi.

### Langkah F — Uji (isi Google Sheets pengujian)
U10 (F1, tabel model), U11 (20 pertanyaan menu/tarif/aturan, target ≥80%), U12 (`scripts/eval_oos`), U13 (kosongkan `GROQ_API_KEY` → harus muncul jawaban "Mode cadangan"; kirim pesan kosong/ >500 huruf → 422), U20–U21.

---
## 5. Kontrak API
Header `x-api-key: <SERVICE_API_KEY>` untuk semua endpoint kecuali `/health`, `/docs`.
| Endpoint | Body | Keluaran inti |
|---|---|---|
| `POST /predict-intent` | `{"text": "..."}` | `intent`, `confidence`, `probabilities` |
| `POST /predict-sentiment` | `{"text": "..."}` | `sentiment`, `confidence` |
| `POST /chat` | `{"message": "...", "history": [{"role":"user","content":"..."}]}` | `reply`, `intent`, `action`, `sentiment`, `sources`, `used_llm`, `fallback` |
| `POST /recommend-package` | `{"people":4,"budget":200000,"hours":1,"period":"malam"}` | `items`, `total`, `message` (EX-5) |
| `POST /weekly-summary` | `{"week_label":"22-28 Des","metrics":{...angka dasbor}}` | `summary` (EX-3; tanpa data → "Belum ada data") |
| `POST /promo-caption` | `{"quiet_hours":["Selasa 14.00-17.00"],"platform":"Instagram"}` | `caption` (EX-4) |
| `GET /health` | – | status, mode RAG, LLM aktif/tidak |

Kesalahan: `422` input tidak valid (pesan jelas), `401` key salah, `500` kesalahan umum. Kegagalan/kuota Gemini **tidak** error: layanan memakai jawaban cadangan dari data Tera Cafe.

## 6. Keamanan & batasan jujur
- API key hanya di env; `.env` tidak di-commit; tidak ada data pribadi di dataset.
- Dataset & knowledge base **dummy**; skor test-split tinggi karena template saling mirip → pakai skor *holdout* sebagai gambaran realistis, dan sebut keterbatasan ini saat demo.
- Rekomendasi paket dihitung deterministik dari data menu/tarif (bukan karangan LLM). Ringkasan dan caption diminta hanya memakai angka yang dikirim.
- Intent dengan confidence < `INTENT_THRESHOLD` (0.5) dianggap `lainnya`.

## 7. Hasil model (dari `docs/model_report.md`)
Data intent: tanya_info 300, booking 230, feedback_keluhan 170, lainnya 130 (sengaja tidak seimbang). Penanganan imbalance: `class_weight=balanced` + augmentasi (hapus 1 kata acak pada kelas minoritas) + GridSearchCV (tuning hyperparameter). Metrik: F1-macro. *Test F1 tinggi karena data dummy berbasis template; **holdout** (kalimat tulisan tangan) lebih realistis.*

**Intent — dengan class_weight + augmentasi**
| Model | CV F1 | Test F1 | Holdout F1 |
|---|---|---|---|
| MultinomialNB | 0.9917 | 0.9847 | 0.8246 |
| **LogisticRegression (dipilih)** | 1.0 | 1.0 | 0.8223 |
| LinearSVC (calibrated) | 0.9988 | 1.0 | 0.7937 |

Baseline tanpa penanganan imbalance: NB 0.9792 / LR 0.9869 / SVC 0.9944 (CV F1). Alasan memilih LR: CV F1 tertinggi, probabilitas stabil untuk ambang `INTENT_THRESHOLD`.

**Sentimen (positif 160, negatif 160)**
| Model | CV F1 | Test F1 | Holdout F1 |
|---|---|---|---|
| MultinomialNB | 0.9727 | 0.9844 | 0.9373 |
| LogisticRegression | 0.9845 | 1.0 | 0.873 |
| **LinearSVC (calibrated, dipilih)** | 0.9922 | 1.0 | 0.875 |

**Uji 10 pertanyaan di luar konteks (U12):** 10/10 ditolak (`docs/oos_result.md`). Uji otomatis: `pytest` 10 lulus.

## 8. Checklist deliverable
AI-1 README ✔ (bagian 1–2) · AI-2 model sendiri ✔ `training/train.py` · AI-3 perbandingan 3 model ✔ (bagian 7) · AI-4 Gemini ✔ · AI-5 FastAPI ✔ · AI-6 RAG ChromaDB ✔ (fallback TF-IDF) · AI-7 routing + tolak OOS ✔ ✔ 10/10 · AI-8 class_weight + augmentasi + F1 ✔ · AI-9 sentimen ✔ · AI-10 Swagger + error handling ✔ · EX-3/4/5 ✔

## 9. Data Science (Rafid) — sudah termasuk di zip ini
Detail lengkap: `ds/README.md`. Laporan: `docs/ds/`. Hasil uji: `pytest` 16 lulus; dasbor dijalankan dengan Streamlit AppTest tanpa error; angka dasbor cocok dengan hitung ulang independen (`docs/ds/verifikasi.md`).
**Hasil forecasting (MAE sesi/jam, uji 14 hari terakhir, split waktu):** Baseline 1.281 · **Ridge 0.943 (dipilih)** · RandomForest 0.967.

### Langkah G — Deploy dasbor Streamlit (gratis)
1. Push repo ke GitHub. Buka https://share.streamlit.io → **New app** → pilih repo, branch, *Main file path* = `ds/dashboard.py` (kalau monorepo, path menyesuaikan, mis. `ai-service/ds/dashboard.py`).
2. Dependensi dibaca dari `ds/requirements.txt`. Jika gagal menemukannya, buat repo kecil berisi folder `ds/` + `ds/requirements.txt` di root.
3. Salin URL aplikasi, mis. `https://tera-dasbor.streamlit.app`.

### Langkah H — Tampilkan di halaman owner (FS-8 / DS-9)
Dua cara, boleh dipakai keduanya:
- **Iframe dasbor penuh:** `<iframe src="https://tera-dasbor.streamlit.app/?embed=true" style="width:100%;height:900px;border:0" />`
- **Data JSON lewat back-end Express** (agar bisa digambar dengan komponen React sendiri). Endpoint (header `x-api-key`):
  `GET /ds/summary?hari=Sabtu&meja=1&jam_min=10&jam_max=23` · `GET /ds/forecast` · `GET /ds/weekly-metrics` · `GET /ds/quiet-hours`
```js
router.get("/owner/dashboard", async (req, res) => {          // route Express, hanya untuk owner yang login
  try {
    const [s, f] = await Promise.all([ai.get("/ds/summary"), ai.get("/ds/forecast")]);
    res.json({ summary: s.data, forecast: f.data });
  } catch (e) { res.status(503).json({ message: "Dasbor sedang tidak tersedia, coba lagi nanti." }); }  // FS-7
});
// EX-3 ringkasan mingguan: ambil angka, lalu kirim apa adanya
router.get("/owner/weekly-summary", async (req, res) => {
  const { data: w } = await ai.get("/ds/weekly-metrics");     // {week_label, metrics}
  const { data } = await ai.post("/weekly-summary", w);
  res.json(data);
});
// EX-4 draf caption promo dari jam sepi hasil prediksi
router.post("/owner/promo-caption", async (req, res) => {
  const { data: q } = await ai.get("/ds/quiet-hours");        // {quiet_hours:[...]}
  const { data } = await ai.post("/promo-caption", { ...q, platform: req.body.platform || "Instagram" });
  res.json(data);
});
```
Catatan: endpoint `/ds/*` di Render membaca `ds/data/clean/usage_clean.csv` di repo (read-only). Untuk memperbarui data di web, ganti file itu lalu push (Render auto-deploy), atau unggah lewat dasbor Streamlit (unggahan tidak tersimpan permanen).

### Checklist DS
DS-1 ✔ · DS-2 ✔ · DS-3 ✔ · DS-4 ✔ · DS-5 ✔ (Streamlit, filter, unggah) · DS-6 ✔ (label SIMULASI) · DS-7 ✔ (kamus data, cek duplikat/kebocoran, format serah-terima) · DS-8 ✔ · DS-9 ✔ (endpoint + iframe).
**Sebelum demo:** minta rekap asli ke owner dan ganti data dummy; sampaikan di demo bahwa angka saat ini simulasi. Prompt asisten kini memakai template + few-shot (AI-6).
