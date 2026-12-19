"""Konfigurasi layanan AI & konstanta operasional Tera Cafe & Billiard (A26-CS076)."""
import os
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

BASE_DIR = Path(__file__).resolve().parent.parent

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
INTERNAL_API_KEY = os.getenv("INTERNAL_API_KEY", "").strip()
LLM_TIMEOUT_SECONDS = float(os.getenv("LLM_TIMEOUT_SECONDS", "12"))
INTENT_CONFIDENCE_THRESHOLD = float(os.getenv("INTENT_CONFIDENCE_THRESHOLD", "0.30"))
RAG_MIN_SIMILARITY = float(os.getenv("RAG_MIN_SIMILARITY", "0.08"))

CHROMA_DB_PATH = os.getenv("CHROMA_DB_PATH", str(BASE_DIR / "chroma_db"))
KNOWLEDGE_BASE_PATH = os.getenv("KNOWLEDGE_BASE_PATH", str(BASE_DIR / "data" / "tera_knowledge_base.json"))
OPERATIONAL_AUDIT_PATH = os.getenv("OPERATIONAL_AUDIT_PATH", str(BASE_DIR / "data" / "operational_audit_simulasi.json"))
WEEKLY_SAMPLE_PATH = os.getenv("WEEKLY_SAMPLE_PATH", str(BASE_DIR / "data" / "weekly_metrics_simulasi.json"))
INTENT_MODEL_PATH = os.getenv("INTENT_MODEL_PATH", str(BASE_DIR / "artifacts" / "intent_model.joblib"))
SENTIMENT_MODEL_PATH = os.getenv("SENTIMENT_MODEL_PATH", str(BASE_DIR / "artifacts" / "sentiment_model.joblib"))

# Konstanta operasional dari data lapangan (bisa dioverride env bila ada pembaruan owner)
TOTAL_TABLES = int(os.getenv("TOTAL_TABLES", "3"))
LATE_TOLERANCE_MINUTES = int(os.getenv("LATE_TOLERANCE_MINUTES", "10"))
DEFAULT_AVG_DURATION_MINUTES = int(os.getenv("DEFAULT_AVG_DURATION_MINUTES", "120"))  # rata-rata 2 jam
SIANG_AVG_DURATION_MINUTES = int(os.getenv("SIANG_AVG_DURATION_MINUTES", "90"))       # siang 1-2 jam
MALAM_AVG_DURATION_MINUTES = int(os.getenv("MALAM_AVG_DURATION_MINUTES", "120"))      # malam 2 jam
WEEKDAY_AVG_DURATION_MINUTES = int(os.getenv("WEEKDAY_AVG_DURATION_MINUTES", "105"))  # hari kerja 1,5-2 jam
WEEKEND_AVG_DURATION_MINUTES = int(os.getenv("WEEKEND_AVG_DURATION_MINUTES", "165"))  # weekend 2,5-3 jam
