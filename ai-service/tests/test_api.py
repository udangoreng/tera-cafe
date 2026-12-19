import os
os.environ["GROQ_API_KEY"] = ""; os.environ["GEMINI_API_KEY"] = ""      # paksa mode cadangan (tanpa API)
os.environ["SERVICE_API_KEY"] = ""
os.environ["USE_CHROMA"] = "false"
import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture(scope="module")
def c():
    with TestClient(app) as cl:
        yield cl

def test_health(c): assert c.get("/health").json()["status"] == "ok"
def test_intent(c):
    r = c.post("/predict-intent", json={"text": "tarif billiard malam berapa"}).json()
    assert r["intent"] == "tanya_info"
def test_sentiment(c):
    assert c.post("/predict-sentiment", json={"text": "pelayanan mengecewakan dan kotor"}).json()["sentiment"] == "negatif"
def test_invalid_empty(c):
    r = c.post("/chat", json={"message": ""}); assert r.status_code == 422 and r.json()["error"] == "input_tidak_valid"
def test_too_long(c): assert c.post("/chat", json={"message": "a" * 600}).status_code == 422
def test_oos_refused(c):
    assert c.post("/chat", json={"message": "tolong buatkan kode python"}).json()["action"] == "refused"
def test_chat_fallback(c):
    r = c.post("/chat", json={"message": "tarif billiard malam berapa"}).json()
    assert r["fallback"] is True and "30.000" in r["reply"]
def test_package(c):
    r = c.post("/recommend-package", json={"people": 4, "budget": 200000, "hours": 1}).json()
    assert r["feasible"] and r["total"] <= 200000
def test_package_too_small(c):
    assert c.post("/recommend-package", json={"people": 4, "budget": 5000}).json()["feasible"] is False
def test_weekly_empty(c):
    assert "Belum ada data" in c.post("/weekly-summary", json={"week_label": "W1"}).json()["summary"]
