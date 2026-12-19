"""Pembuatan jawaban lewat API model generatif proprietary (Gemini, REST).

Aktif hanya jika GEMINI_API_KEY dan GEMINI_MODEL diisi. Jika tidak aktif atau gagal,
pemanggil memakai jawaban dari dokumen (extractive) sehingga aplikasi tetap bisa dipakai.
"""
import os

import httpx

TIMEOUT_SECONDS = 10.0

SYSTEM_PROMPT = (
    "Kamu adalah asisten Tera Cafe & Billiard. Jawab dalam bahasa Indonesia yang sopan, ramah, "
    "dan singkat (maksimal 3 kalimat). Gunakan HANYA informasi pada KONTEKS. Jika jawabannya "
    "tidak ada di KONTEKS, katakan belum tahu dan sarankan bertanya ke staf. "
    "Jangan mengarang harga, jam buka, atau menu."
)

FEW_SHOT = (
    "Contoh 1\n"
    "KONTEKS: Tarif billiard malam hari: Meja 1 Rp35.000 per jam. Meja 2 dan Meja 3 Rp25.000 per jam.\n"
    "PERTANYAAN: Tarif meja 2 malam berapa?\n"
    "JAWABAN: Tarif malam untuk Meja 2 adalah Rp25.000 per jam.\n\n"
    "Contoh 2\n"
    "KONTEKS: Informasi jam buka belum tersedia di data asisten. Silakan tanyakan langsung ke staf.\n"
    "PERTANYAAN: Tutup jam berapa?\n"
    "JAWABAN: Maaf, informasi jam operasional belum tersedia di sistem kami. Silakan tanyakan langsung ke staf ya.\n"
)


class GenerationError(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def is_enabled() -> bool:
    return bool(os.getenv("GEMINI_API_KEY") and os.getenv("GEMINI_MODEL"))


def build_prompt(question: str, contexts: list[str]) -> str:
    ctx = "\n".join(contexts) if contexts else "(tidak ada konteks)"
    return f"{SYSTEM_PROMPT}\n\n{FEW_SHOT}\nSekarang jawab.\nKONTEKS: {ctx}\nPERTANYAAN: {question}\nJAWABAN:"


def generate(question: str, contexts: list[str]) -> str:
    if not is_enabled():
        raise GenerationError("disabled", "API generatif belum dikonfigurasi.")
    model = os.environ["GEMINI_MODEL"]
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    body = {"contents": [{"parts": [{"text": build_prompt(question, contexts)}]}]}
    try:
        r = httpx.post(url, json=body, headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]}, timeout=TIMEOUT_SECONDS)
    except httpx.TimeoutException:
        raise GenerationError("service_unavailable", "API generatif tidak merespons tepat waktu.")
    except httpx.HTTPError:
        raise GenerationError("service_unavailable", "API generatif tidak dapat dijangkau.")
    if r.status_code == 429:
        raise GenerationError("quota_exceeded", "Kuota API generatif habis.")
    if r.status_code != 200:
        raise GenerationError("service_unavailable", f"API generatif mengembalikan status {r.status_code}.")
    try:
        return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, ValueError):
        raise GenerationError("service_unavailable", "Format respons API generatif tidak dikenali.")
