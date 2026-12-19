import hmac

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import generation, modelstore, retriever
from app.config import MODEL_VERSION, get_service_key
from app.schemas import (
    AskRequest,
    AskResponse,
    ErrorResponse,
    IntentResponse,
    SentimentResponse,
    TextRequest,
)
from app.stub import classify_intent, classify_sentiment

app = FastAPI(
    title="Tera Cafe AI Service",
    version="0.1.0",
    description=(
        "Layanan AI untuk asisten Tera Cafe & Billiard. Dipanggil oleh back-end "
        "Express (bukan langsung dari front-end). Versi 0.1 masih memakai stub."
    ),
)


def verify_api_key(x_api_key: str | None = Header(default=None)) -> None:
    key = get_service_key()
    if key and not hmac.compare_digest(x_api_key or "", key):
        raise HTTPException(status_code=401, detail="API key tidak valid.")


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError):
    too_long = any(e.get("type") == "string_too_long" for e in exc.errors())
    if too_long:
        return _error(422, "text_too_long", "Teks terlalu panjang (maksimal 500 karakter).")
    return _error(422, "invalid_input", "Input tidak valid atau kosong.")


@app.exception_handler(StarletteHTTPException)
async def http_handler(_: Request, exc: StarletteHTTPException):
    code = {401: "unauthorized", 404: "not_found", 429: "quota_exceeded", 503: "service_unavailable"}.get(
        exc.status_code, "http_error"
    )
    return _error(exc.status_code, code, str(exc.detail))


_ERROR_RESPONSES = {
    401: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
    429: {"model": ErrorResponse},
    503: {"model": ErrorResponse},
}


def _intent(text: str):
    result = modelstore.predict("intent", text)
    if result is not None:
        return result
    label, conf = classify_intent(text)
    return label, conf, MODEL_VERSION


def _sentiment(text: str):
    result = modelstore.predict("sentiment", text)
    if result is not None:
        return result
    label, conf = classify_sentiment(text)
    return label, conf, MODEL_VERSION


@app.get("/health")
def health():
    return {
        "status": "ok",
        "intent_model": (modelstore.load("intent") or {}).get("version", MODEL_VERSION),
        "sentiment_model": (modelstore.load("sentiment") or {}).get("version", MODEL_VERSION),
        "generation_enabled": generation.is_enabled(),
    }


@app.post(
    "/predict-intent",
    response_model=IntentResponse,
    dependencies=[Depends(verify_api_key)],
    responses=_ERROR_RESPONSES,
    summary="Mengklasifikasikan maksud pesan customer",
)
def predict_intent(body: TextRequest):
    intent, confidence, version = _intent(body.text)
    return IntentResponse(intent=intent, confidence=confidence, model_version=version)


@app.post(
    "/sentiment",
    response_model=SentimentResponse,
    dependencies=[Depends(verify_api_key)],
    responses=_ERROR_RESPONSES,
    summary="Menilai sentimen kritik dan saran",
)
def sentiment(body: TextRequest):
    label, confidence, version = _sentiment(body.text)
    return SentimentResponse(sentiment=label, confidence=confidence, model_version=version)


_TEMPLATES = {
    "booking": ("booking", "Silakan lanjut ke fitur booking atau waiting list di website."),
    "feedback_keluhan": ("owner", "Terima kasih atas masukannya. Pesan Anda kami teruskan ke owner."),
    "sapaan": ("greeting", "Halo! Ada yang bisa kami bantu soal menu, tarif, atau booking meja?"),
    "di_luar_konteks": ("refusal", "Maaf, saya hanya bisa membantu hal seputar Tera Cafe & Billiard."),
}
_NOT_FOUND = "Maaf, informasinya belum tersedia di data kami. Silakan tanyakan langsung ke staf Tera Cafe."


def _answer_info(question: str):
    """Jawab pertanyaan info dari basis pengetahuan; coba API generatif, jika gagal pakai teks dokumen."""
    hits = retriever.search(question, k=2)
    sources = [h["id"] for h in hits]
    if not hits:
        return _NOT_FOUND, [], "template"
    contexts = [h["text"] for h in hits]
    try:
        return generation.generate(question, contexts), sources, "generated"
    except generation.GenerationError:
        return " ".join(contexts), sources, "retrieved"


@app.post(
    "/ask",
    response_model=AskResponse,
    dependencies=[Depends(verify_api_key)],
    responses=_ERROR_RESPONSES,
    summary="Menjawab atau mengarahkan pesan customer",
)
def ask(body: AskRequest):
    intent, _, version = _intent(body.text)
    if intent == "tanya_info":
        answer, sources, source = _answer_info(body.text)
        return AskResponse(intent=intent, routed_to="answer", answer=answer, sources=sources, answer_source=source, model_version=version)
    routed_to, answer = _TEMPLATES[intent]
    return AskResponse(intent=intent, routed_to=routed_to, answer=answer, sources=[], answer_source="template", model_version=version)
