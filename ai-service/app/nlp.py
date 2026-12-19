"""Preprocessing teks bahasa Indonesia (dipakai saat training DAN serving)."""
import re

SLANG = {
    "gk": "tidak", "ga": "tidak", "gak": "tidak", "nggak": "tidak", "ngga": "tidak",
    "tdk": "tidak", "yg": "yang", "bgt": "banget", "bgtt": "banget", "dgn": "dengan",
    "dg": "dengan", "utk": "untuk", "untk": "untuk", "sy": "saya", "gue": "saya",
    "aku": "saya", "dr": "dari", "jd": "jadi", "blm": "belum", "udh": "sudah",
    "sdh": "sudah", "udah": "sudah", "krn": "karena", "karna": "karena", "tp": "tapi",
    "bs": "bisa", "bsa": "bisa", "jg": "juga", "kalo": "kalau", "klo": "kalau",
    "org": "orang", "rb": "ribu", "jt": "juta", "brp": "berapa", "berapaan": "berapa",
    "dmn": "dimana", "gmn": "bagaimana", "gimana": "bagaimana", "kpn": "kapan",
    "bkn": "bukan", "emg": "memang", "mls": "malas", "pake": "pakai", "pesen": "pesan",
    "booking": "booking", "bookingin": "booking", "reservasi": "booking",
}

def preprocess(text: str) -> str:
    t = str(text).lower()
    t = re.sub(r"https?://\S+|www\.\S+", " ", t)          # buang URL
    t = re.sub(r"[^a-z0-9\s]", " ", t)                    # buang tanda baca/emoji
    t = re.sub(r"(.)\1{2,}", r"\1", t)                    # bangeeet -> banget
    t = re.sub(r"\b\d+\b", " <num> ", t) if False else t  # angka dipertahankan
    toks = [SLANG.get(w, w) for w in t.split()]
    return " ".join(toks)
