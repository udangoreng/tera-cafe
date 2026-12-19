import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

class Settings:
    gemini_api_key = os.getenv("GEMINI_API_KEY", "")
    groq_api_key = os.getenv("GROQ_API_KEY", "")
    llm_key = groq_api_key or gemini_api_key
    # otomatis: kunci berawalan "gsk_" = Groq (walau tertulis di GEMINI_API_KEY)
    llm_provider = os.getenv("LLM_PROVIDER") or ("groq" if llm_key.startswith("gsk_") else "gemini")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    service_api_key = os.getenv("SERVICE_API_KEY", "")
    cors_origins = os.getenv("CORS_ORIGINS", "*").split(",")
    intent_threshold = float(os.getenv("INTENT_THRESHOLD", "0.5"))
    llm_timeout = float(os.getenv("LLM_TIMEOUT", "12"))
    use_chroma = os.getenv("USE_CHROMA", "true").lower() == "true"
    models_dir = ROOT / "models"
    knowledge_dir = ROOT / "data" / "knowledge"

settings = Settings()
