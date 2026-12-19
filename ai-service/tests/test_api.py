import httpx
from fastapi.testclient import TestClient

from app import generation
from app.main import app

client = TestClient(app)
INTENTS = {"tanya_info", "booking", "feedback_keluhan", "sapaan", "di_luar_konteks"}


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert "intent_model" in body and "generation_enabled" in body


def test_predict_intent_valid():
    r = client.post("/predict-intent", json={"text": "Tarif meja 2 kalau malam berapa?"})
    assert r.status_code == 200
    body = r.json()
    assert body["intent"] in INTENTS
    assert 0 <= body["confidence"] <= 1


def test_predict_intent_empty_text_rejected():
    r = client.post("/predict-intent", json={"text": "   "})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "invalid_input"


def test_text_too_long_rejected():
    r = client.post("/sentiment", json={"text": "a" * 501})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "text_too_long"


def test_sentiment_valid():
    r = client.post("/sentiment", json={"text": "Pelayanan cepat dan stafnya ramah"})
    assert r.status_code == 200
    assert r.json()["sentiment"] in {"positif", "negatif"}


def test_ask_greeting_and_booking_routes():
    assert client.post("/ask", json={"text": "Halo kak"}).json()["routed_to"] == "greeting"
    assert client.post("/ask", json={"text": "Mau booking meja jam 8 malam untuk 4 orang"}).json()["routed_to"] == "booking"


def test_ask_info_uses_knowledge_base_without_generation(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    body = client.post("/ask", json={"text": "Tarif meja 1 siang berapa?"}).json()
    assert body["routed_to"] == "answer"
    assert body["answer_source"] == "retrieved"
    assert "30.000" in body["answer"]
    assert body["sources"]


def test_ask_info_unknown_topic_points_to_staff(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_MODEL", raising=False)
    body = client.post("/ask", json={"text": "Jam buka sampai jam berapa?"}).json()
    assert "staf" in body["answer"].lower()


def test_generation_success_is_used(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "kunci-uji")
    monkeypatch.setenv("GEMINI_MODEL", "model-uji")

    def fake_post(url, json, headers, timeout):
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Jawaban dari model."}]}}]})

    monkeypatch.setattr(generation.httpx, "post", fake_post)
    body = client.post("/ask", json={"text": "Tarif meja 1 siang berapa?"}).json()
    assert body["answer_source"] == "generated"
    assert body["answer"] == "Jawaban dari model."


def test_generation_quota_falls_back_to_documents(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "kunci-uji")
    monkeypatch.setenv("GEMINI_MODEL", "model-uji")
    monkeypatch.setattr(generation.httpx, "post", lambda *a, **k: httpx.Response(429, json={}))
    r = client.post("/ask", json={"text": "Tarif meja 1 siang berapa?"})
    assert r.status_code == 200
    assert r.json()["answer_source"] == "retrieved"
    assert "30.000" in r.json()["answer"]


def test_generation_timeout_falls_back(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "kunci-uji")
    monkeypatch.setenv("GEMINI_MODEL", "model-uji")

    def boom(*a, **k):
        raise httpx.TimeoutException("lambat")

    monkeypatch.setattr(generation.httpx, "post", boom)
    assert client.post("/ask", json={"text": "Tarif meja 1 siang berapa?"}).json()["answer_source"] == "retrieved"


def test_api_key_required_when_configured(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_KEY", "rahasia-uji")
    r = client.post("/predict-intent", json={"text": "halo"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "unauthorized"
    ok = client.post("/predict-intent", json={"text": "halo"}, headers={"X-API-Key": "rahasia-uji"})
    assert ok.status_code == 200
