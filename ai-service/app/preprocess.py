"""Preprocessing teks yang dipakai SAMA PERSIS saat pelatihan dan saat layanan berjalan."""
import re

_SLANG = {
    "gak": "tidak", "ga": "tidak", "nggak": "tidak", "ngga": "tidak", "gk": "tidak", "tdk": "tidak",
    "yg": "yang", "dgn": "dengan", "brp": "berapa", "bgt": "banget", "udh": "sudah", "sdh": "sudah",
    "blm": "belum", "jg": "juga", "krn": "karena", "utk": "untuk", "bs": "bisa", "dpt": "dapat",
    "pake": "pakai", "pesen": "pesan", "nanya": "tanya", "tanyain": "tanya", "dong": "",
    "aja": "saja", "kalo": "kalau", "gimana": "bagaimana", "gmn": "bagaimana", "kmrn": "kemarin",
}
_NON_ALNUM = re.compile(r"[^a-z0-9\s]")
_REPEAT = re.compile(r"(.)\1{2,}")
_SPACES = re.compile(r"\s+")


def normalize_text(text: str) -> str:
    t = str(text).lower()
    t = _REPEAT.sub(r"\1\1", t)
    t = _NON_ALNUM.sub(" ", t)
    tokens = [_SLANG.get(tok, tok) for tok in t.split()]
    return _SPACES.sub(" ", " ".join(tokens)).strip()
