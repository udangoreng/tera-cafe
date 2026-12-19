"""PENGGANTI SEMENTARA (stub) agar kontrak API bisa dipakai tim Full-Stack sejak minggu 1.

Ini BUKAN model utama Main Quest. Pada minggu 2 isi fungsi di sini diganti
dengan model intent dan sentimen yang dilatih sendiri oleh tim.
"""

_SAPAAN = ("halo", "hai", "hi", "selamat pagi", "selamat siang", "selamat sore", "selamat malam", "permisi")
_BOOKING = ("booking", "pesan meja", "reservasi", "waiting list", "antre", "antri")
_FEEDBACK = ("kecewa", "rusak", "kotor", "lambat", "keluhan", "saran", "puas", "mantap", "bagus", "mengecewakan")
_INFO = ("menu", "tarif", "harga", "berapa", "jam buka", "aturan", "loyalty", "stempel", "tidak pedas")

_POSITIF = ("bagus", "mantap", "puas", "enak", "bersih", "ramah", "nyaman", "suka")
_NEGATIF = ("kecewa", "rusak", "kotor", "lambat", "jelek", "mahal", "mengecewakan", "berisik")


def classify_intent(text: str) -> tuple[str, float]:
    t = text.lower()
    if any(t.startswith(s) for s in _SAPAAN) and len(t.split()) <= 4:
        return "sapaan", 0.5
    if any(k in t for k in _BOOKING):
        return "booking", 0.5
    if any(k in t for k in _FEEDBACK):
        return "feedback_keluhan", 0.5
    if any(k in t for k in _INFO):
        return "tanya_info", 0.5
    return "di_luar_konteks", 0.5


def classify_sentiment(text: str) -> tuple[str, float]:
    t = text.lower()
    pos = sum(k in t for k in _POSITIF)
    neg = sum(k in t for k in _NEGATIF)
    return ("positif", 0.5) if pos > neg else ("negatif", 0.5)
