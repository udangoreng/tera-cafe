import hmac, logging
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

log = logging.getLogger("ai")
S: dict = {}

@asynccontextmanager
async def lifespan(app):
    try:
        S["intent"] = joblib.load(settings.models_dir / "intent.joblib")
        S["sentiment"] = joblib.load(settings.models_dir / "sentiment.joblib")
    except FileNotFoundError:
        raise RuntimeError("Model belum ada di folder models/. Jalankan: python -m training.train")
    S["rag"] = Retriever()
    yield

app = FastAPI(title="Tera Cafe AI Service", version="1.0.0",
              description="Layanan AI: klasifikasi intent, sentimen, asisten chat (RAG + Gemini), rekomendasi paket, ringkasan mingguan, draf promo.",
              lifespan=lifespan)
app.include_router(ds_router)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_methods=["*"], allow_headers=["*"])

def auth(x_api_key: str = Header(default="")):
    if settings.service_api_key and not hmac.compare_digest(x_api_key, settings.service_api_key):
        raise HTTPException(status_code=401, detail="API key layanan AI tidak valid")

@app.exception_handler(RequestValidationError)
async def _val(request: Request, exc: RequestValidationError):
    det = [{"field": ".".join(str(x) for x in e["loc"][1:]), "pesan": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"error": "input_tidak_valid", "message": "Input tidak valid. Periksa kembali isian Anda.", "detail": det})

@app.exception_handler(HTTPException)
async def _http(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"error": "http_error", "message": exc.detail})

@app.exception_handler(Exception)
async def _any(request: Request, exc: Exception):
    log.exception("error tak terduga")
    return JSONResponse(status_code=500, content={"error": "server_error", "message": "Terjadi kesalahan pada layanan AI. Coba lagi nanti."})

def _predict(name, text):
    m = S[name]
    probs = {str(c): float(p) for c, p in zip(m.classes_, m.predict_proba([text])[0])}
    lab = max(probs, key=probs.get)
    return lab, probs[lab], probs

def _intent(text):
    lab, conf, probs = _predict("intent", text)
    if conf < settings.intent_threshold:  # tidak yakin -> anggap di luar konteks
        lab = "lainnya"
    return lab, conf, probs

@app.get("/health", tags=["sistem"])
def health():
    return {"status": "ok", "rag_mode": S["rag"].mode, "llm_configured": bool(settings.llm_key), "llm_provider": settings.llm_provider}

@app.post("/predict-intent", response_model=IntentOut, tags=["model"], dependencies=[Depends(auth)])
def predict_intent(body: TextIn):
    lab, conf, probs = _intent(body.text)
    return IntentOut(intent=lab, confidence=round(conf, 4), probabilities={k: round(v, 4) for k, v in probs.items()})

@app.post("/predict-sentiment", response_model=SentimentOut, tags=["model"], dependencies=[Depends(auth)])
def predict_sentiment(body: TextIn):
    lab, conf, _ = _predict("sentiment", body.text)
    return SentimentOut(sentiment=lab, confidence=round(conf, 4))

SYSTEM = ("Kamu asisten virtual Tera Cafe & Billiard (Magetan). Jawab singkat, ramah, bahasa Indonesia santai namun sopan. "
          "Jawab HANYA berdasarkan KONTEKS yang diberikan. Jika informasi tidak ada di konteks, katakan belum tahu dan arahkan bertanya ke staf. "
          "Jangan mengarang tarif, menu, atau aturan.")

FEWSHOT = """CONTOH GAYA JAWABAN (ikuti gaya, angka/nama harus diambil dari KONTEKS, jangan disalin dari contoh):
Q: Tarif main malam berapa?
A: Tarif malam [nominal dari KONTEKS] per jam per meja ya kak. Mau sekalian cek meja yang kosong? 🎱
Q: Boleh telat kalau sudah dapat giliran?
A: Boleh kak, toleransinya [batas dari KONTEKS]. Lewat dari itu giliran diberikan ke antrean berikutnya.
Q: Ada menu apa aja?
A: Ada [contoh makanan & minuman dari KONTEKS]. Detail lengkap ada di halaman Menu ya kak."""

@app.post("/chat", response_model=ChatOut, tags=["asisten"], dependencies=[Depends(auth)])
def chat(body: ChatIn):
    msg = body.message
    lab, conf, _ = _intent(msg)
    base = dict(intent=lab, confidence=round(conf, 4), sources=[], used_llm=False, fallback=False)
    if lab == "lainnya":
        return ChatOut(reply="Maaf, aku cuma bisa bantu seputar Tera Cafe & Billiard: menu, tarif, aturan, ketersediaan meja, dan booking. Ada yang bisa kubantu soal itu?", action="refused", **base)
    if lab == "booking":
        return ChatOut(reply="Siap! Untuk booking atau masuk waiting list, silakan buka halaman Ketersediaan Meja di website ini lalu pilih meja kosong. Kalau semua meja penuh, kamu otomatis masuk antrean dengan estimasi waktu tunggu.", action="booking", **base)
    if lab == "feedback_keluhan":
        s, _, _ = _predict("sentiment", msg)
        r = "Terima kasih banyak atas masukannya, senang kamu nyaman!" if s == "positif" else "Mohon maaf atas ketidaknyamanannya. Masukanmu sudah kami teruskan ke owner untuk ditindaklanjuti."
        return ChatOut(reply=r, action="forward_owner", sentiment=s, **base)
    # tanya_info
    if any(k in msg.lower() for k in ("paket", "budget", "anggaran")):
        people, budget = packages.parse_people_budget(msg)
        if people and budget:
            rec = packages.recommend(people, budget, 1.0, "malam")
            return ChatOut(reply=rec["message"] + " (Asumsi 1 jam tarif malam; data menu bisa belum lengkap.)", action="package", **base)
        return ChatOut(reply="Boleh sebutkan jumlah orang dan budgetnya? Misalnya: '4 orang budget 150rb', nanti kubantu susun paket main dan makan.", action="none", **base)
    ctx = S["rag"].search(msg, 3)
    hist = "\n".join(f"{t.role}: {t.content}" for t in body.history[-4:])
    prompt = FEWSHOT + "\n\nKONTEKS:\n" + "\n".join(f"- {c}" for c in ctx) + f"\n\nRIWAYAT:\n{hist}\n\nPERTANYAAN: {msg}\nJAWABAN:"
    base["sources"] = ctx
    try:
        base["used_llm"] = True
        return ChatOut(reply=llm.generate(prompt, SYSTEM), action="none", **base)
    except llm.LLMError as e:
        log.warning("LLM gagal: %s", e)
        base["used_llm"], base["fallback"] = False, True
        txt = " ".join(ctx[:2]) if ctx else "Maaf, informasi itu belum kami miliki. Silakan tanya langsung ke staf."
        return ChatOut(reply="(Mode cadangan) " + txt, action="none", **base)

@app.post("/recommend-package", tags=["fitur tambahan"], dependencies=[Depends(auth)])
def recommend_package(body: PackageIn):
    return packages.recommend(body.people, body.budget, body.hours, body.period)

@app.post("/weekly-summary", tags=["fitur tambahan"], dependencies=[Depends(auth)])
def weekly_summary(body: WeeklyIn):
    m = {k: v for k, v in (body.metrics or {}).items() if v not in (None, "", [])}
    if not m:
        return {"summary": "Belum ada data untuk minggu ini.", "used_llm": False}
    facts = "\n".join(f"- {k}: {v}" for k, v in m.items())
    try:
        t = llm.generate(f"Minggu: {body.week_label}\nAngka dasbor:\n{facts}\n\nBuat ringkasan 3-4 kalimat untuk owner. Gunakan HANYA angka di atas, jangan menambah angka baru.",
                         "Kamu analis data untuk owner kafe billiard. Bahasa Indonesia, ringkas, tanpa mengarang angka.")
        return {"summary": t, "used_llm": True}
    except llm.LLMError:
        return {"summary": f"Ringkasan {body.week_label}: " + "; ".join(f"{k} = {v}" for k, v in m.items()) + ".", "used_llm": False}

@app.post("/promo-caption", tags=["fitur tambahan"], dependencies=[Depends(auth)])
def promo_caption(body: PromoIn):
    d = packages._data(); t = d["tarif_per_jam_per_meja"]
    hrs = ", ".join(body.quiet_hours)
    try:
        c = llm.generate(f"Jam sepi: {hrs}\nTarif siang Rp{t['siang']} dan malam Rp{t['malam']} per jam per meja.\n"
                         f"Buat 1 draf caption {body.platform} untuk mengajak main di jam sepi. Jangan menjanjikan diskon/promo yang tidak disebutkan; hanya pakai tarif dan aturan di atas. Maks 60 kata, boleh 2-3 emoji.",
                         "Kamu admin sosial media Tera Cafe & Billiard. Bahasa Indonesia santai.")
        return {"caption": c, "used_llm": True}
    except llm.LLMError:
        return {"caption": f"Lagi sepi nih di jam {hrs}! Yuk main billiard di Tera Cafe & Billiard, meja banyak yang kosong 🎱 Cek ketersediaan meja langsung di website kami.", "used_llm": False}
