"""Fitur generatif lewat API proprietary (Gemini, REST). Kunci hanya dari env."""
import hashlib, requests
from .config import settings

class LLMError(Exception):
    pass

_cache: dict = {}

def generate(prompt: str, system: str = "", max_tokens: int = 700) -> str:
    if not settings.gemini_api_key:
        raise LLMError("GEMINI_API_KEY belum diset")
    key = hashlib.sha256((system + "|" + prompt).encode()).hexdigest()
    if key in _cache:
        return _cache[key]
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": max_tokens}}
    if system:
        body["systemInstruction"] = {"parts": [{"text": system}]}
    try:
        r = requests.post(url, json=body, headers={"x-goog-api-key": settings.gemini_api_key}, timeout=settings.llm_timeout)
    except requests.RequestException as e:
        raise LLMError(f"koneksi/timeout: {type(e).__name__}")
    if r.status_code == 429:
        raise LLMError("kuota API habis")
    if r.status_code != 200:
        raise LLMError(f"status {r.status_code}")
    try:
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, ValueError):
        raise LLMError("respons kosong/tidak valid")
    if len(_cache) > 200:
        _cache.clear()
    _cache[key] = text
    return text
