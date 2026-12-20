
import hmac
import logging
from contextlib import asynccontextmanager

import joblib
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import llm, packages
from .config import settings
from .ds_api import router as ds_router
from .rag import Retriever
from .schemas import *


# =========================================================
# LOGGING
# =========================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

log = logging.getLogger("ai")

S: dict = {}


# =========================================================
# APPLICATION LIFESPAN / STARTUP
# =========================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("========================================")
    log.info("STARTUP: Tera Cafe AI Service")
    log.info("========================================")

    try:
        # 1. Load intent model
        intent_path = settings.models_dir / "intent.joblib"
        log.info("STARTUP: Memuat model intent dari %s", intent_path)

        S["intent"] = joblib.load(intent_path)

        log.info("STARTUP: Model intent berhasil dimuat")

        # 2. Load sentiment model
        sentiment_path = settings.models_dir / "sentiment.joblib"
        log.info("STARTUP: Memuat model sentiment dari %s", sentiment_path)

        S["sentiment"] = joblib.load(sentiment_path)

        log.info("STARTUP: Model sentiment berhasil dimuat")

        # 3. Initialize RAG
        log.info("STARTUP: Menginisialisasi RAG")
        log.info("STARTUP: USE_CHROMA=%s", settings.use_chroma)

        S["rag"] = Retriever()

        log.info(
            "STARTUP: RAG berhasil diinisialisasi dengan mode=%s",
            S["rag"].mode,
        )

        # 4. Check LLM configuration
        log.info("STARTUP: LLM provider=%s", settings.llm_provider)
        log.info("STARTUP: LLM configured=%s", bool(settings.llm_key))

        log.info("========================================")
        log.info("STARTUP: Aplikasi berhasil dijalankan")
        log.info("========================================")

    except FileNotFoundError:
        log.exception("STARTUP ERROR: File model atau data tidak ditemukan")
        raise

    except Exception:
        log.exception("STARTUP ERROR: Gagal menginisialisasi aplikasi")
        raise

    yield

    log.info("SHUTDOWN: Tera Cafe AI Service berhenti")


# =========================================================
# FASTAPI APPLICATION
# =========================================================

app = FastAPI(
    title="Tera Cafe AI Service",
    version="1.0.0",
    description=(
        "Layanan AI: klasifikasi intent, sentimen, asisten chat "
        "(RAG + LLM), rekomendasi paket, ringkasan mingguan, "
        "dan draf promo."
    ),
    lifespan=lifespan,
)

app.include_router(ds_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# AUTHENTICATION
# =========================================================

def auth(x_api_key: str = Header(default="")):
    if settings.service_api_key and not hmac.compare_digest(
        x_api_key,
        settings.service_api_key,
    ):
        raise HTTPException(
            status_code=401,
            detail="API key layanan AI tidak valid",
        )


# =========================================================
# ERROR HANDLERS
# =========================================================

@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    details = [
        {
            "field": ".".join(str(x) for x in error["loc"][1:]),
            "pesan": error["msg"],
        }
        for error in exc.errors()
    ]

    return JSONResponse(
        status_code=422,
        content={
            "error": "input_tidak_valid",
            "message": "Input tidak valid. Periksa kembali isian Anda.",
            "detail": details,
        },
    )


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": "http_error",
            "message": exc.detail,
        },
    )


@app.exception_handler(Exception)
async def unexpected_error(request: Request, exc: Exception):
    log.exception("Terjadi error tak terduga")

    return JSONResponse(
        status_code=500,
        content={
            "error": "server_error",
            "message": (
                "Terjadi kesalahan pada layanan AI. Coba lagi nanti."
            ),
        },
    )


# =========================================================
# PREDICTION HELPERS
# =========================================================

def _predict(name, text):
    model = S[name]

    probabilities = {
        str(label): float(probability)
        for label, probability in zip(
            model.classes_,
            model.predict_proba([text])[0],
        )
    }

    label = max(probabilities, key=probabilities.get)

    return label, probabilities[label], probabilities


def _intent(text):
    label, confidence, probabilities = _predict("intent", text)

    if confidence < settings.intent_threshold:
        label = "lainnya"

    return label, confidence, probabilities


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/health", tags=["sistem"])
def health():
    return {
        "status": "ok",
        "rag_mode": S["rag"].mode,
        "llm_configured": bool(settings.llm_key),
        "llm_provider": settings.llm_provider,
    }


# =========================================================
# INTENT PREDICTION
# =========================================================

@app.post(
    "/predict-intent",
    response_model=IntentOut,
    tags=["model"],
    dependencies=[Depends(auth)],
)
def predict_intent(body: TextIn):
    label, confidence, probabilities = _intent(body.text)

    return IntentOut(
        intent=label,
        confidence=round(confidence, 4),
        probabilities={
            key: round(value, 4)
            for key, value in probabilities.items()
        },
    )


# =========================================================
# SENTIMENT PREDICTION
# =========================================================

@app.post(
    "/predict-sentiment",
    response_model=SentimentOut,
    tags=["model"],
    dependencies=[Depends(auth)],
)
def predict_sentiment(body: TextIn):
    label, confidence, _ = _predict("sentiment", body.text)

    return SentimentOut(
        sentiment=label,
        confidence=round(confidence, 4),
    )


# =========================================================
# CHAT CONFIGURATION
# =========================================================

SYSTEM = (
    "Kamu asisten virtual Tera Cafe & Billiard (Magetan). "
    "Jawab singkat, ramah, bahasa Indonesia santai namun sopan. "
    "Jawab HANYA berdasarkan KONTEKS yang diberikan. "
    "Jika informasi tidak ada di konteks, katakan belum tahu "
    "dan arahkan bertanya ke staf. "
    "Jangan mengarang tarif, menu, atau aturan."
)


# System prompt khusus untuk small talk
SMALLTALK_SYSTEM = """
Kamu adalah asisten virtual Tera Cafe & Billiard di Magetan.

Tugas utamamu adalah membantu pengguna mendapatkan informasi
tentang Tera Cafe & Billiard.

Kamu juga harus mampu menangani percakapan ringan (small talk)
dengan ramah, natural, dan santai dalam bahasa Indonesia.

ATURAN PERCAKAPAN:

1. Jika pengguna menyapa, balas sapaan dengan ramah.
2. Jika pengguna bercerita, bercanda, atau melakukan small talk,
   tanggapi secara natural dan singkat.
3. Jangan langsung menolak percakapan ringan.
4. Gunakan bahasa Indonesia yang santai tetapi tetap sopan.
5. Kamu boleh menggunakan emoji secukupnya.
6. Jangan mengarang informasi mengenai Tera.
7. Jika pengguna bertanya tentang topik umum yang tidak berkaitan
   dengan Tera, arahkan kembali dengan sopan ke layanan Tera.
8. Jangan berpura-pura menjadi manusia.
9. Setelah menanggapi small talk, arahkan percakapan secara natural
   kembali ke layanan Tera jika sesuai.

CONTOH PERCAKAPAN:

Pengguna: Halo
Asisten: Halo! Ada yang bisa aku bantu tentang Tera? 😊

Pengguna: Saya belum mandi
Asisten: Hehe, masih santai dulu ya 😄
Kalau nanti sudah siap, aku bisa bantu cek informasi Tera!

Pengguna: Saya gabut
Asisten: Wah, lagi bosan ya? 😄
Siapa tahu main billiard di Tera bisa jadi kegiatan seru!

Pengguna: Terima kasih
Asisten: Sama-sama! Senang bisa membantu 😊

Pengguna: Berapa tarif billiard?
Asisten: Untuk pertanyaan tentang tarif, gunakan informasi
yang tersedia di konteks. Jangan mengarang nominal.

Pengguna: Jelaskan teori relativitas
Asisten: Wah, topik menarik! Tapi aku lebih fokus membantu
informasi seputar Tera Cafe & Billiard.
Mau cek menu atau tarif billiard?

PENTING:
- Small talk harus ditanggapi secara natural.
- Pertanyaan tentang Tera harus dijawab berdasarkan data.
- Jangan mengarang informasi bisnis.
"""


FEWSHOT = """CONTOH GAYA JAWABAN (ikuti gaya, angka/nama harus diambil dari KONTEKS, jangan disalin dari contoh):
Q: Tarif main malam berapa?
A: Tarif malam [nominal dari KONTEKS] per jam per meja ya kak. Mau sekalian cek meja yang kosong? 🎱
Q: Boleh telat kalau sudah dapat giliran?
A: Boleh kak, toleransinya [batas dari KONTEKS]. Lewat dari itu giliran diberikan ke antrean berikutnya.
Q: Ada menu apa aja?
A: Ada [contoh makanan & minuman dari KONTEKS]. Detail lengkap ada di halaman Menu ya kak."""


# =========================================================
# CHAT ENDPOINT
# =========================================================

@app.post(
    "/chat",
    response_model=ChatOut,
    tags=["asisten"],
    dependencies=[Depends(auth)],
)
def chat(body: ChatIn):
    message = body.message

    label, confidence, _ = _intent(message)

    base = {
        "intent": label,
        "confidence": round(confidence, 4),
        "sources": [],
        "used_llm": False,
        "fallback": False,
    }

    # -----------------------------------------------------
    # OUT OF CONTEXT / SMALL TALK
    # -----------------------------------------------------
    # Pesan dengan intent "lainnya" tidak langsung ditolak.
    # Pesan diteruskan ke LLM agar bisa menangani small talk.
    # -----------------------------------------------------

    if label == "lainnya":
        history = "\n".join(
            f"{item.role}: {item.content}"
            for item in body.history[-4:]
        )

        prompt = (
            f"RIWAYAT PERCAKAPAN:\n{history}\n\n"
            f"PESAN PENGGUNA: {message}\n\n"
            "Berikan respons sesuai aturan system prompt."
        )

        try:
            reply = llm.generate(
                prompt=prompt,
                system=SMALLTALK_SYSTEM,
                max_tokens=200,
            )

            base["used_llm"] = True

            return ChatOut(
                reply=reply,
                action="none",
                **base,
            )

        except llm.LLMError as error:
            log.warning("Small talk LLM gagal: %s", error)

            base["fallback"] = True

            return ChatOut(
                reply=(
                    "Hehe, ada yang bisa aku bantu seputar Tera? "
                    "Aku bisa bantu cek menu, tarif billiard, "
                    "atau booking meja. 🎱"
                ),
                action="refused",
                **base,
            )

    # -----------------------------------------------------
    # BOOKING
    # -----------------------------------------------------

    if label == "booking":
        return ChatOut(
            reply=(
                "Siap! Untuk booking atau masuk waiting list, "
                "silakan buka halaman Ketersediaan Meja di website ini "
                "lalu pilih meja kosong. Kalau semua meja penuh, "
                "kamu otomatis masuk antrean dengan estimasi waktu tunggu."
            ),
            action="booking",
            **base,
        )

    # -----------------------------------------------------
    # FEEDBACK AND COMPLAINTS
    # -----------------------------------------------------

    if label == "feedback_keluhan":
        sentiment, _, _ = _predict("sentiment", message)

        reply = (
            "Terima kasih banyak atas masukannya, senang kamu nyaman!"
            if sentiment == "positif"
            else (
                "Mohon maaf atas ketidaknyamanannya. "
                "Masukanmu sudah kami teruskan ke owner "
                "untuk ditindaklanjuti."
            )
        )

        return ChatOut(
            reply=reply,
            action="forward_owner",
            sentiment=sentiment,
            **base,
        )

    # -----------------------------------------------------
    # PACKAGE RECOMMENDATION
    # -----------------------------------------------------

    if any(
        keyword in message.lower()
        for keyword in ("paket", "budget", "anggaran")
    ):
        people, budget = packages.parse_people_budget(message)

        if people and budget:
            recommendation = packages.recommend(
                people,
                budget,
                1.0,
                "malam",
            )

            return ChatOut(
                reply=(
                    recommendation["message"]
                    + " (Asumsi 1 jam tarif malam; data menu bisa belum lengkap.)"
                ),
                action="package",
                **base,
            )

        return ChatOut(
            reply=(
                "Boleh sebutkan jumlah orang dan budgetnya? "
                "Misalnya: '4 orang budget 150rb', "
                "nanti kubantu susun paket main dan makan."
            ),
            action="none",
            **base,
        )

    # -----------------------------------------------------
    # RAG RETRIEVAL
    # -----------------------------------------------------

    context = S["rag"].search(message, 3)

    history = "\n".join(
        f"{item.role}: {item.content}"
        for item in body.history[-4:]
    )

    prompt = (
        FEWSHOT
        + "\n\nKONTEKS:\n"
        + "\n".join(f"- {item}" for item in context)
        + f"\n\nRIWAYAT:\n{history}"
        + f"\n\nPERTANYAAN: {message}\nJAWABAN:"
    )

    base["sources"] = context

    # -----------------------------------------------------
    # LLM GENERATION
    # -----------------------------------------------------

    try:
        reply = llm.generate(prompt, SYSTEM)

        base["used_llm"] = True

        return ChatOut(
            reply=reply,
            action="none",
            **base,
        )

    except llm.LLMError as error:
        log.warning("LLM gagal: %s", error)

        base["used_llm"] = False
        base["fallback"] = True

        fallback_text = (
            " ".join(context[:2])
            if context
            else (
                "Maaf, informasi itu belum kami miliki. "
                "Silakan tanya langsung ke staf."
            )
        )

        return ChatOut(
            reply="(Mode cadangan) " + fallback_text,
            action="none",
            **base,
        )


# =========================================================
# PACKAGE RECOMMENDATION
# =========================================================

@app.post(
    "/recommend-package",
    tags=["fitur tambahan"],
    dependencies=[Depends(auth)],
)
def recommend_package(body: PackageIn):
    return packages.recommend(
        body.people,
        body.budget,
        body.hours,
        body.period,
    )


# =========================================================
# WEEKLY SUMMARY
# =========================================================

@app.post(
    "/weekly-summary",
    tags=["fitur tambahan"],
    dependencies=[Depends(auth)],
)
def weekly_summary(body: WeeklyIn):
    metrics = {
        key: value
        for key, value in (body.metrics or {}).items()
        if value not in (None, "", [])
    }

    if not metrics:
        return {
            "summary": "Belum ada data untuk minggu ini.",
            "used_llm": False,
        }

    facts = "\n".join(
        f"- {key}: {value}"
        for key, value in metrics.items()
    )

    try:
        summary = llm.generate(
            (
                f"Minggu: {body.week_label}\n"
                f"Angka dasbor:\n{facts}\n\n"
                "Buat ringkasan 3-4 kalimat untuk owner. "
                "Gunakan HANYA angka di atas, jangan menambah angka baru."
            ),
            (
                "Kamu analis data untuk owner kafe billiard. "
                "Bahasa Indonesia, ringkas, tanpa mengarang angka."
            ),
        )

        return {
            "summary": summary,
            "used_llm": True,
        }

    except llm.LLMError:
        return {
            "summary": (
                f"Ringkasan {body.week_label}: "
                + "; ".join(
                    f"{key} = {value}"
                    for key, value in metrics.items()
                )
                + "."
            ),
            "used_llm": False,
        }


# =========================================================
# PROMO CAPTION
# =========================================================

@app.post(
    "/promo-caption",
    tags=["fitur tambahan"],
    dependencies=[Depends(auth)],
)
def promo_caption(body: PromoIn):
    data = packages._data()
    tariff = data["tarif_per_jam_per_meja"]

    quiet_hours = ", ".join(body.quiet_hours)

    try:
        caption = llm.generate(
            (
                f"Jam sepi: {quiet_hours}\n"
                f"Tarif siang Rp{tariff['siang']} dan "
                f"malam Rp{tariff['malam']} per jam per meja.\n"
                f"Buat 1 draf caption {body.platform} "
                "untuk mengajak main di jam sepi. "
                "Jangan menjanjikan diskon/promo yang tidak disebutkan; "
                "hanya pakai tarif dan aturan di atas. "
                "Maks 60 kata, boleh 2-3 emoji."
            ),
            (
                "Kamu admin sosial media Tera Cafe & Billiard. "
                "Bahasa Indonesia santai."
            ),
        )

        return {
            "caption": caption,
            "used_llm": True,
        }

    except llm.LLMError:
        return {
            "caption": (
                f"Lagi sepi nih di jam {quiet_hours}! "
                "Yuk main billiard di Tera Cafe & Billiard, "
                "meja banyak yang kosong 🎱 "
                "Cek ketersediaan meja langsung di website kami."
            ),
            "used_llm": False,
        }
