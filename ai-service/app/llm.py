"""Fitur generatif lewat API proprietary (Gemini, REST). Kunci hanya dari env."""
import hashlib, requests
from .config import settings

class LLMError(Exception):
    pass

_cache: dict = {}

def generate(prompt: str, system: str = "", max_tokens: int = 700) -> str:
    if not settings.llm_key:
        raise LLMError("API key LLM belum diset")
    key = hashlib.sha256((settings.llm_provider + system + "|" + prompt).encode()).hexdigest()
    if key in _cache:
        return _cache[key]
    if settings.llm_provider == "groq":      # API kompatibel OpenAI
        url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {settings.llm_key}"}
        msgs = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": prompt}]
        body = {"model": settings.groq_model, "messages": msgs, "temperature": 0.3, "max_tokens": max_tokens}
    else:                                    # Gemini
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
        headers = {"x-goog-api-key": settings.llm_key}
        body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.3, "maxOutputTokens": max_tokens}}
        if system:
            body["systemInstruction"] = {"parts": [{"text": system}]}
    try:
        r = requests.post(url, json=body, headers=headers, timeout=settings.llm_timeout)
    except requests.RequestException as e:
        raise LLMError(f"koneksi/timeout: {type(e).__name__}")
    if r.status_code == 429:
        raise LLMError("kuota API habis")
    if r.status_code != 200:
        raise LLMError(f"status {r.status_code}")
    try:
        j = r.json()
        text = (j["choices"][0]["message"]["content"] if settings.llm_provider == "groq"
                else j["candidates"][0]["content"]["parts"][0]["text"]).strip()
    except (KeyError, IndexError, ValueError):
        raise LLMError("respons kosong/tidak valid")
    if len(_cache) > 200:
        _cache.clear()
    _cache[key] = text
    return text
