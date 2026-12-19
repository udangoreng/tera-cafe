"""
FastAPI Service — Tera Cafe & Billiard (A26-CS076).
Endpoints:
  - GET  /health                    -> Status model & mode RAG
  - POST /predict-intent            -> Model klasifikasi intent buatan sendiri (AI-2, AI-5)
  - POST /predict-sentiment         -> Model sentimen kritik/saran anonim (AI-9, AI-5)
  - POST /chat                      -> Gerbang intent -> routing / RAG ChromaDB + Gemini API (AI-4, AI-6, AI-7, AI-10)
  - POST /estimate-wait             -> Estimasi waktu tunggu waiting list (EX-2)
  - POST /recommend-package         -> Rekomendasi paket main & makan sesuai budget (EX-5)
  - POST /owner/weekly-summary      -> Ringkasan mingguan owner dari angka dasbor (EX-3)
  - POST /owner/promo-draft         -> Draf caption promo jam sepi IG/Threads (EX-4)
  - GET  /owner/operational-stats   -> Audit statistik operasional simulasi (pengganti sementara bila DS belum ready)
  - GET  /owner/weekly-sample       -> Sampel mingguan (Minggu 1-4 + Minggu 5 kosong untuk uji U19)
"""
import json
import sys
from pathlib import Path
from typing import Dict, List, Literal, Optional

import joblib
from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "training"))

from app.business_logic import (
    build_promo_caption_prompt,
    build_weekly_summary_prompt,
    build_weekly_summary_template,
    estimate_wait_time,
    fallback_promo_caption,
    recommend_packages,
)
from app.config import (
    INTENT_CONFIDENCE_THRESHOLD,
    INTENT_MODEL_PATH,
    RAG_MIN_SIMILARITY,
    INTERNAL_API_KEY,
    OPERATIONAL_AUDIT_PATH,
    SENTIMENT_MODEL_PATH,
    TOTAL_TABLES,
    WEEKLY_SAMPLE_PATH,
)
from app.llm_client import LLMServiceError, fallback_rag_answer, generate_text
from app.rag_service import TeraRAGService, build_rag_prompt
from preprocessing import preprocess_text

app = FastAPI(
    title="Tera Cafe & Billiard AI Service (A26-CS076)",
    description=(
        "REST API FastAPI untuk serving model klasifikasi intent buatan sendiri, "
        "model analisis sentimen kritik saran anonim, pipeline RAG + Gemini API, "
        "serta endpoint pendukung EX-2, EX-3, EX-4, dan EX-5."
    ),
    version="1.0.0",
)

rag_service = TeraRAGService()


def _load_artifact(path_str: str):
    p = Path(path_str)
    if p.exists():
        return joblib.load(p)
    return None


def _load_json(path_str: str) -> Dict:
    p = Path(path_str)
    if p.exists():
        with open(p, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


intent_artifact = _load_artifact(INTENT_MODEL_PATH)
sentiment_artifact = _load_artifact(SENTIMENT_MODEL_PATH)


def verify_internal_key(x_internal_api_key: Optional[str] = Header(default=None)):
    """Jika INTERNAL_API_KEY diset di .env, hanya Express back-end yang diizinkan memanggil."""
    if INTERNAL_API_KEY and x_internal_api_key != INTERNAL_API_KEY:
        raise HTTPException(
            status_code=401,
            detail="Akses layanan AI tidak diizinkan (header X-Internal-API-Key tidak valid).",
        )


INTENT_ACTIONS = {
    "tanya_info": "rag_answer",
    "booking": "redirect_booking",
    "feedback_keluhan": "forward_to_owner_with_sentiment",
    "lainnya": "polite_refusal",
}

OUT_OF_SCOPE_REPLY = (
    "Maaf ya, saya hanya bisa membantu pertanyaan seputar Tera Cafe & Billiard "
    "(informasi menu, tarif, aturan main, booking/antrean 3 meja billiard, serta kritik & saran)."
)


def predict_intent_internal(text: str) -> Dict:
    if intent_artifact is None:
        raise HTTPException(status_code=503, detail="Model intent belum tersedia. Jalankan training terlebih dahulu.")
    cleaned = preprocess_text(text)
    if not cleaned:
        raise HTTPException(status_code=422, detail="Teks tidak mengandung kata yang valid untuk diproses.")

    model = intent_artifact["model"]
    probs = model.predict_proba([cleaned])[0]
    classes = list(model.classes_)
    best_idx = int(probs.argmax())
    raw_intent = str(classes[best_idx])
    confidence = float(probs[best_idx])

    final_intent = raw_intent if confidence >= INTENT_CONFIDENCE_THRESHOLD else "lainnya"
    prob_map = {str(classes[i]): round(float(probs[i]), 4) for i in range(len(classes))}

    return {
        "intent": final_intent,
        "raw_intent": raw_intent,
        "confidence": round(confidence, 4),
        "threshold": INTENT_CONFIDENCE_THRESHOLD,
        "action": INTENT_ACTIONS.get(final_intent, "polite_refusal"),
        "probabilities": prob_map,
        "model_source": f"custom_ml:{intent_artifact.get('best_model_name', 'unknown')}",
    }


def predict_sentiment_internal(text: str) -> Dict:
    if sentiment_artifact is None:
        raise HTTPException(status_code=503, detail="Model sentimen belum tersedia. Jalankan training terlebih dahulu.")
    cleaned = preprocess_text(text)
    if not cleaned:
        raise HTTPException(status_code=422, detail="Teks kritik/saran tidak mengandung kata yang valid.")

    model = sentiment_artifact["model"]
    probs = model.predict_proba([cleaned])[0]
    classes = list(model.classes_)
    best_idx = int(probs.argmax())
    return {
        "sentiment": str(classes[best_idx]),
        "confidence": round(float(probs[best_idx]), 4),
        "probabilities": {str(classes[i]): round(float(probs[i]), 4) for i in range(len(classes))},
        "model_source": f"custom_ml:{sentiment_artifact.get('best_model_name', 'unknown')}",
    }


# --- Schemas ---
class TextRequest(BaseModel):
    text: str = Field(..., min_length=2, max_length=500, examples=["Tarif main billiard malam berapa?"])


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=500, examples=["Toleransi keterlambatan berapa menit?"])


class WaitEstimateRequest(BaseModel):
    tables_remaining_minutes: List[int] = Field(..., max_length=10, examples=[[15, 30, 45]])
    queue_count: int = Field(..., ge=0, le=100, examples=[3])
    avg_duration_minutes: Optional[int] = Field(None, ge=30, le=240, examples=[120])
    total_tables: int = Field(TOTAL_TABLES, ge=1, le=20)
    target_position: Optional[int] = Field(None, ge=1, le=100)
    time_slot: Optional[Literal["siang", "malam"]] = None
    is_weekend: Optional[bool] = None
    current_hour: Optional[int] = Field(None, ge=0, le=23)


class PackageRequest(BaseModel):
    num_people: int = Field(..., ge=1, le=30, examples=[4])
    budget: int = Field(..., ge=0, le=10_000_000, examples=[150000])
    time_slot: Literal["siang", "malam"] = "malam"
    hours: int = Field(2, ge=1, le=8)


class WeeklySummaryRequest(BaseModel):
    period_label: str = Field("Minggu ini", max_length=80)
    total_sessions: int = Field(0, ge=0)
    peak_day: str = Field("-", max_length=30)
    peak_hour: str = Field("-", max_length=30)
    quiet_hour: str = Field("-", max_length=30)
    top_table: str = Field("-", max_length=30)
    avg_duration_minutes: float = Field(0, ge=0)
    late_rate_percent: float = Field(0, ge=0, le=100)
    full_hours_percent: Optional[float] = Field(None, ge=0, le=100)
    feedback_positive: int = Field(0, ge=0)
    feedback_negative: int = Field(0, ge=0)
    use_llm_polish: bool = True


class PromoDraftRequest(BaseModel):
    platform: Literal["instagram", "threads"] = "instagram"
    quiet_day: str = Field(..., min_length=2, max_length=40, examples=["Selasa"])
    quiet_hour: str = Field(..., min_length=2, max_length=40, examples=["10:00-11:00"])
    promo_note: Optional[str] = Field(None, max_length=200, examples=[None])


# --- Endpoints ---
@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "intent_model_loaded": intent_artifact is not None,
        "sentiment_model_loaded": sentiment_artifact is not None,
        "rag_mode": rag_service.mode,
    }


@app.post("/predict-intent", tags=["Core ML"], dependencies=[Depends(verify_internal_key)])
def predict_intent_endpoint(req: TextRequest):
    cleaned = req.text.strip()
    if len(cleaned) < 2:
        raise HTTPException(status_code=422, detail="Pesan tidak boleh kosong.")
    return predict_intent_internal(cleaned)


@app.post("/predict-sentiment", tags=["Core ML"], dependencies=[Depends(verify_internal_key)])
def predict_sentiment_endpoint(req: TextRequest):
    cleaned = req.text.strip()
    if len(cleaned) < 2:
        raise HTTPException(status_code=422, detail="Teks kritik/saran tidak boleh kosong.")
    return predict_sentiment_internal(cleaned)


@app.post("/chat", tags=["Assistant"], dependencies=[Depends(verify_internal_key)])
async def chat_endpoint(req: ChatRequest):
    msg = req.message.strip()
    if len(msg) < 2:
        raise HTTPException(status_code=422, detail="Pesan tidak boleh kosong.")

    # Model intent buatan sendiri SELALU menjadi gerbang utama (AI-4)
    intent_res = predict_intent_internal(msg)
    intent = intent_res["intent"]

    if intent == "lainnya":
        return {
            **intent_res,
            "reply": OUT_OF_SCOPE_REPLY,
            "used_fallback": False,
            "sources": [],
            "rag_mode": None,
        }

    if intent == "booking":
        return {
            **intent_res,
            "reply": (
                "Untuk cek status 3 meja billiard, melakukan booking, atau masuk waiting list, "
                "silakan buka menu Ketersediaan Meja & Booking di website ini. "
                "Jangan lupa toleransi keterlambatan maksimal 10 menit (terutama ramai di jam 19.00-21.00)!"
            ),
            "used_fallback": False,
            "sources": ["meja-01", "alur-01"],
            "rag_mode": None,
        }

    if intent == "feedback_keluhan":
        sentiment_res = predict_sentiment_internal(msg) if sentiment_artifact is not None else None
        return {
            **intent_res,
            "sentiment": sentiment_res,
            "reply": (
                "Terima kasih atas masukan/keluhan Anda. Pesan ini diteruskan ke owner Tera Cafe & Billiard. "
                "Anda juga dapat mengirim masukan tanpa identitas melalui menu Kritik & Saran Anonim."
            ),
            "used_fallback": False,
            "sources": [],
            "rag_mode": None,
        }

    # intent == "tanya_info" -> RAG + guardrail relevansi domain + Gemini API
    retrieved, rag_mode = rag_service.retrieve(msg, top_k=3)
    if rag_mode == "tfidf_fallback" and retrieved and retrieved[0].get("score", 0.0) < RAG_MIN_SIMILARITY:
        return {
            **intent_res,
            "intent": "lainnya",
            "action": "polite_refusal",
            "guardrail": "low_kb_relevance",
            "top_kb_score": retrieved[0].get("score", 0.0),
            "reply": OUT_OF_SCOPE_REPLY,
            "used_fallback": False,
            "sources": [],
            "rag_mode": rag_mode,
        }
    prompt = build_rag_prompt(msg, retrieved)
    used_fallback = False
    error_code = None

    try:
        reply = await generate_text(prompt)
    except LLMServiceError as exc:
        used_fallback = True
        error_code = exc.code
        reply = fallback_rag_answer(retrieved)

    return {
        **intent_res,
        "reply": reply,
        "used_fallback": used_fallback,
        "fallback_reason": error_code,
        "rag_mode": rag_mode,
        "sources": [d["title"] for d in retrieved],
    }


@app.post("/estimate-wait", tags=["EX Features"], dependencies=[Depends(verify_internal_key)])
def estimate_wait_endpoint(req: WaitEstimateRequest):
    if req.target_position is not None and req.queue_count > 0 and req.target_position > req.queue_count:
        raise HTTPException(
            status_code=422,
            detail="target_position tidak boleh lebih besar dari queue_count.",
        )
    return estimate_wait_time(
        tables_remaining_minutes=req.tables_remaining_minutes,
        queue_count=req.queue_count,
        avg_duration_minutes=req.avg_duration_minutes,
        total_tables=req.total_tables,
        target_position=req.target_position,
        time_slot=req.time_slot,
        is_weekend=req.is_weekend,
        current_hour=req.current_hour,
    )


@app.post("/recommend-package", tags=["EX Features"], dependencies=[Depends(verify_internal_key)])
async def recommend_package_endpoint(req: PackageRequest):
    result = recommend_packages(
        kb_data=rag_service.kb_data,
        num_people=req.num_people,
        budget=req.budget,
        time_slot=req.time_slot,
        hours=req.hours,
    )
    summary_text = (
        f"Rekomendasi untuk {req.num_people} orang ({result['tables_needed']} meja, slot {req.time_slot}, "
        f"{req.hours} jam, budget Rp{req.budget:,}). "
    )
    if result["packages"]:
        best = result["packages"][0]
        summary_text += f"Pilihan: {best['name']} dengan total Rp{best['total_price']:,}."
    if result["limitations"]:
        summary_text += " Catatan: " + " ".join(result["limitations"])
    result["reply"] = summary_text
    return result


@app.post("/owner/weekly-summary", tags=["EX Features"], dependencies=[Depends(verify_internal_key)])
async def weekly_summary_endpoint(req: WeeklySummaryRequest):
    base = build_weekly_summary_template(req.model_dump())
    if not base["has_data"] or not req.use_llm_polish:
        return {**base, "used_fallback": False}

    try:
        polished = await generate_text(build_weekly_summary_prompt(base))
        return {"has_data": True, "summary": polished, "source_numbers": base["source_numbers"], "used_fallback": False}
    except LLMServiceError:
        return {**base, "used_fallback": True}


@app.post("/owner/promo-draft", tags=["EX Features"], dependencies=[Depends(verify_internal_key)])
async def promo_draft_endpoint(req: PromoDraftRequest):
    tarif_info = rag_service.kb_data.get("tarif_structured", {})
    siang_p = (tarif_info.get("siang") or {}).get("price_per_hour")
    malam_p = (tarif_info.get("malam") or {}).get("price_per_hour")
    if siang_p is None or malam_p is None:
        tariff_label = "Hubungi staf / cek halaman tarif resmi (nominal menunggu konfirmasi owner)"
    else:
        tariff_label = f"Siang Rp{siang_p:,}/jam | Malam Rp{malam_p:,}/jam"

    prompt = build_promo_caption_prompt(req.platform, req.quiet_day, req.quiet_hour, tariff_label, req.promo_note)
    try:
        caption = await generate_text(prompt)
        return {"platform": req.platform, "caption": caption, "used_fallback": False, "tariff_label": tariff_label}
    except LLMServiceError as exc:
        caption = fallback_promo_caption(req.platform, req.quiet_day, req.quiet_hour, tariff_label, req.promo_note)
        return {
            "platform": req.platform,
            "caption": caption,
            "used_fallback": True,
            "fallback_reason": exc.code,
            "tariff_label": tariff_label,
        }


@app.get("/owner/operational-stats", tags=["Mock DS Fallback"], dependencies=[Depends(verify_internal_key)])
def operational_stats_endpoint():
    """Statistik agregat terkalibrasi (data_simulasi_terkalibrasi_owner) untuk dasbor sementara."""
    return _load_json(OPERATIONAL_AUDIT_PATH)


@app.get("/owner/weekly-sample", tags=["Mock DS Fallback"], dependencies=[Depends(verify_internal_key)])
def weekly_sample_endpoint():
    """Sampel metrik mingguan (Minggu 1-4 + Minggu 5 kosong untuk uji U19)."""
    return _load_json(WEEKLY_SAMPLE_PATH)
