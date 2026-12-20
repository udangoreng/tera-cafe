# ☕ TERA Cafe & Billiard

**Integrated Cafe & Billiard Management System with AI-Powered Customer Assistant**

TERA Cafe & Billiard adalah aplikasi berbasis web yang dikembangkan untuk mendukung pengelolaan layanan cafe dan billiard. Sistem ini mengintegrasikan antarmuka pelanggan, backend API, serta layanan Artificial Intelligence (AI) untuk membantu pengguna memperoleh informasi seputar layanan TERA Cafe & Billiard.

## ✨ Key Features

### 1. Customer Website

- Informasi dan tampilan layanan cafe dan billiard.
- Informasi menu dan layanan.
- Informasi tarif dan ketersediaan meja.
- Fitur bantuan pelanggan melalui chatbot AI.

### 2. Admin Management

- Pengelolaan informasi dan layanan cafe.
- Pengelolaan data menu dan tarif.
- Pengelolaan informasi meja billiard.
- Monitoring aktivitas dan data operasional sesuai fitur yang tersedia.

### 3. AI Customer Assistant

- Chatbot berbasis Large Language Model (LLM).
- Memahami intent atau maksud pertanyaan pengguna.
- Menggunakan pendekatan Retrieval-Augmented Generation (RAG) untuk membantu memberikan jawaban berdasarkan informasi TERA Cafe.
- Integrasi dengan Groq API.
- Fallback response ketika layanan AI tidak tersedia.

### 4. Machine Learning

- Intent classification.
- Sentiment analysis.
- Model machine learning disimpan pada direktori `ai-service/models/`.

## 🏗️ System Architecture

Project ini menggunakan pendekatan modular yang terdiri dari tiga layanan utama:

| Component  | Technology          | Responsibility                                                 |
| ---------- | ------------------- | -------------------------------------------------------------- |
| Frontend   | React.js            | User interface                                                 |
| Backend    | Node.js, Express.js | REST API dan komunikasi aplikasi                               |
| AI Service | Python, FastAPI     | AI chatbot, RAG, intent classification, dan sentiment analysis |
| LLM        | Groq API            | Generative AI response                                         |
| Deployment | Vercel, Render      | Application hosting                                            |

### Application Flow

1. Pengguna berinteraksi melalui frontend.
2. Frontend mengirimkan request ke backend Express.
3. Backend meneruskan permintaan chatbot ke AI Service.
4. AI Service melakukan pemrosesan intent dan mengambil konteks yang relevan melalui RAG.
5. Groq API digunakan untuk menghasilkan jawaban ketika diperlukan.
6. Hasil pemrosesan dikirim kembali melalui backend ke frontend.

## 📁 Project Structure

```text
tera-cafe/
│
├── frontend/                  # React frontend application
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── backend/                   # Express backend API
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── ai-service/                # Python AI service
│   ├── app/
│   ├── models/
│   │   ├── intent.joblib
│   │   └── sentiment.joblib
│   ├── requirements.txt
│   └── render.yaml
│
├── .gitignore
└── README.md
```

## 🛠️ Requirements

Pastikan perangkat sudah memiliki:

- Git
- Node.js dan npm
- Python 3.12 atau versi yang sesuai dengan dependencies
- pip
- API Key Groq
- Visual Studio Code (recommended)

## 🚀 Installation & Setup

### 1. Clone Repository

```bash
git clone https://github.com/udangoreng/tera-cafe.git

cd tera-cafe
```

### 2. Setup Frontend

```bash
cd frontend

npm install
```

Buat file `.env` berdasarkan `.env.example`, kemudian isi konfigurasi yang diperlukan.

Jalankan frontend menggunakan script development yang tersedia pada `frontend/package.json`.

### 3. Setup Backend

Buka terminal baru:

```bash
cd backend

npm install
```

Buat file `.env` berdasarkan `.env.example` dan sesuaikan konfigurasi backend.

Jalankan backend menggunakan script development yang tersedia pada `backend/package.json`.

### 4. Setup AI Service

Buka terminal baru:

```bash
cd ai-service

python -m venv .venv
```

Aktifkan virtual environment.

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Buat file `.env` berdasarkan konfigurasi environment AI Service yang digunakan.

Pastikan API key Groq dan konfigurasi model sudah tersedia sebelum menjalankan layanan AI.

Jalankan FastAPI menggunakan entry point aplikasi yang tersedia pada project.

> Catatan: Nama environment variable, command startup, dan konfigurasi port harus mengikuti file konfigurasi aktual masing-masing service.

## 🔐 Environment Configuration

Project menggunakan environment variables untuk menyimpan konfigurasi dan informasi rahasia.

File environment yang perlu disiapkan:

| Service    | Template                                     |
| ---------- | -------------------------------------------- |
| Frontend   | `frontend/.env.example`                      |
| Backend    | `backend/.env.example`                       |
| AI Service | `ai-service/.env.example` (perlu disediakan) |

**Important Security Notes:**

- Jangan mengunggah file `.env` asli ke GitHub.
- Jangan menuliskan API key secara langsung di source code.
- Gunakan `.env.example` sebagai template konfigurasi.
- Gunakan environment variables pada platform deployment.

## 🌐 Deployment

Aplikasi memiliki layanan deployment terpisah:

| Service    | Platform | URL                              |
| ---------- | -------- | -------------------------------- |
| Frontend   | Vercel   | https://teracafe-beta.vercel.app |
| Backend    | Vercel   | https://tera-cafe.vercel.app     |
| AI Service | Render   | https://tera-cafe.onrender.com   |

URL tersebut merupakan endpoint deployment yang digunakan dalam integrasi aplikasi. Ketersediaan layanan bergantung pada status deployment masing-masing platform.

## 🤖 AI Service Overview

AI Service bertanggung jawab menangani pemrosesan pesan pengguna.

Komponen utamanya meliputi:

- **Intent Classification:** mengidentifikasi maksud pertanyaan pengguna.
- **Sentiment Analysis:** menganalisis sentimen pesan.
- **Retrieval-Augmented Generation:** mengambil informasi relevan sebagai konteks jawaban.
- **LLM Integration:** menggunakan Groq API untuk menghasilkan respons.
- **Fallback Handling:** menangani kondisi ketika layanan AI mengalami gangguan.

Model machine learning yang digunakan disimpan di:

```text
ai-service/models/
├── intent.joblib
└── sentiment.joblib
```

## 📦 Machine Learning Model Files

Model machine learning disertakan dalam distribusi project dan juga disediakan melalui Google Drive sesuai ketentuan pengumpulan.

**Google Drive Model Repository:**

[[INSERT GOOGLE DRIVE LINK HERE]
](https://drive.google.com/drive/folders/1pqKv479Rp4H1lcSDnVX29t_Xc9y7A1F1?usp=sharing)
Pastikan folder Google Drive telah diberikan akses **Viewer** kepada:

`capstone@student.devacademy.id`

## 🔒 Security

Beberapa praktik keamanan yang diterapkan dalam project:

- API key disimpan melalui environment variables.
- Endpoint tertentu menggunakan mekanisme API key authentication.
- Validasi request dilakukan pada sisi backend dan AI Service.
- File konfigurasi rahasia tidak disertakan dalam repository.

## 👥 Contributors

**Team TERA Cafe & Billiard**

Developed as a capstone project.

Repository: https://github.com/udangoreng/tera-cafe

## 📄 License

This project is developed for educational and capstone project purposes.
