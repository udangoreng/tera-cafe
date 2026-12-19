import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

class Settings:
    gemini_api_key = os.getenv("GEMINI_API_KEY", "")
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    service_api_key = os.getenv("SERVICE_API_KEY", "")
    cors_origins = os.getenv("CORS_ORIGINS", "*").split(",")
    intent_threshold = float(os.getenv("INTENT_THRESHOLD", "0.5"))
    llm_timeout = float(os.getenv("LLM_TIMEOUT", "12"))
    use_chroma = os.getenv("USE_CHROMA", "true").lower() == "true"
    models_dir = ROOT / "models"
    knowledge_dir = ROOT / "data" / "knowledge"

settings = Settings()
