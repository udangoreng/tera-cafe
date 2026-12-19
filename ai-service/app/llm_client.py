"""Klien REST API Gemini (AI-4, AI-10) dengan timeout & penanganan kuota habis (429)."""
from typing import Dict, List
import httpx

from app.config import GEMINI_API_KEY, GEMINI_MODEL, LLM_TIMEOUT_SECONDS


class LLMServiceError(Exception):
    def __init__(self, code: str, user_message: str):
        self.code = code
        self.user_message = user_message
        super().__init__(user_message)


async def generate_text(prompt: str) -> str:
    if not GEMINI_API_KEY or not GEMINI_MODEL:
        raise LLMServiceError(
            "missing_config",
            "Layanan AI generatif belum dikonfigurasi (GEMINI_API_KEY / GEMINI_MODEL kosong).",
        )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "maxOutputTokens": 450},
    }

    try:
        async with httpx.AsyncClient(timeout=LLM_TIMEOUT_SECONDS) as client:
            resp = await client.post(url, json=payload)
    except httpx.TimeoutException:
        raise LLMServiceError(
            "timeout",
            "Asisten AI sedang lambat merespons (timeout). Menampilkan jawaban cadangan dari data resmi.",
        )
    except httpx.RequestError:
        raise LLMServiceError(
            "network_error",
            "Koneksi ke layanan AI generatif bermasalah. Menampilkan jawaban cadangan.",
        )

    if resp.status_code == 429:
        raise LLMServiceError(
            "quota_exceeded",
            "Kuota layanan AI generatif sedang habis. Menampilkan jawaban cadangan dari FAQ resmi Tera Cafe.",
        )
    if resp.status_code in (401, 403):
        raise LLMServiceError(
            "auth_error",
            "Kunci akses layanan AI tidak valid. Silakan hubungi pengelola.",
        )
    if resp.status_code >= 400:
        raise LLMServiceError(
            "api_error",
            "Layanan AI generatif sedang mengalami gangguan. Menampilkan jawaban cadangan.",
        )

    data = resp.json()
    try:
        text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
        if not text:
            raise KeyError("empty_text")
        return text
    except (KeyError, IndexError, TypeError):
        raise LLMServiceError(
            "invalid_response",
            "Respons layanan AI tidak dapat diproses. Menampilkan jawaban cadangan.",
        )


def fallback_rag_answer(retrieved_docs: List[Dict]) -> str:
    """Jawaban cadangan berbasis dokumen resmi saat API timeout/kuota habis (AI-10, U13)."""
    if not retrieved_docs:
        return (
            "Maaf, layanan asisten sedang sibuk dan informasi terkait belum ditemukan. "
            "Silakan cek halaman Menu/Tarif atau hubungi staf Tera Cafe & Billiard langsung."
        )
    top = retrieved_docs[0]
    return (
        f"[Mode cadangan — data resmi] {top['title']}: {top['content']} "
        "(Catatan: layanan generatif sedang sibuk/kuota tercapai.)"
    )
