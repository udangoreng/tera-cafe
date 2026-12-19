"""
Preprocessing teks Bahasa Indonesia untuk model intent & sentimen Tera Cafe & Billiard (AI-2, AI-9).
Catatan penting:
  - Kata negasi ('tidak', 'bukan', 'belum', 'kurang', 'jangan') SENGAJA DIPERTAHANKAN
    agar kalimat sentimen seperti "AC tidak dingin" tidak kehilangan polaritas negatifnya.
  - Angka tetap dipertahankan agar konteks '3 meja', '10 menit', '19.00', '2 jam' tidak hilang.
"""
import re

SLANG_MAP = {
    "ga": "tidak",
    "gak": "tidak",
    "gk": "tidak",
    "ngga": "tidak",
    "nggak": "tidak",
    "tdk": "tidak",
    "tak": "tidak",
    "blm": "belum",
    "bgt": "banget",
    "malem": "malam",
    "brp": "berapa",
    "dpt": "dapat",
    "yg": "yang",
    "dgn": "dengan",
    "utk": "untuk",
    "krn": "karena",
    "aja": "saja",
    "dr": "dari",
    "sm": "sama",
    "tmsk": "termasuk",
    "min": "admin",
    "rekomen": "rekomendasi",
    "pesen": "pesan",
    "boking": "booking",
    "bokingin": "booking",
    "reserv": "booking",
    "reserve": "booking",
    "cancel": "batal",
    "antri": "antrean",
    "antrian": "antrean",
    "ngantre": "antrean",
    "nunggu": "tunggu",
    "rb": "ribu",
    "k": "ribu",
    "org": "orang",
    "mejanya": "meja",
    "stiknya": "stik",
    "rame": "ramai",
    "dateng": "datang",
    "kelar": "selesai",
    "gimana": "bagaimana",
    "gmn": "bagaimana",
    "kalo": "kalau",
    "udah": "sudah",
    "udh": "sudah",
    "tp": "tapi",
    "bikin": "buat",
    "gaenak": "tidak enak",
    "mantul": "mantap",
    "gercep": "cepat",
    "hp": "ponsel",
    "ac": "ac",
    "qr": "qr",
    "qris": "qris",
}

# Stopword ringan TANPA kata negasi
LIGHT_STOPWORDS = {
    "yang", "dan", "di", "ke", "dari", "pada", "ini", "itu", "nya",
    "sih", "dong", "deh", "nih", "ya", "kah", "pun", "lah", "kan",
    "tuh", "kok", "mah", "juga", "saja", "ada",
}


def preprocess_text(text: str, remove_stopwords: bool = True) -> str:
    """Membersihkan dan menormalisasi pesan pelanggan Bahasa Indonesia."""
    if not isinstance(text, str):
        return ""
    # 1. Case folding
    t = text.lower().strip()
    # 2. Hapus URL
    t = re.sub(r"http\S+|www\.\S+", " ", t)
    # 3. Hapus karakter non-alfanumerik (pertahankan huruf, angka, spasi)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    # 4. Normalisasi huruf memanjang (mis. 'enaaaak' -> 'enaak')
    t = re.sub(r"(.)\1{2,}", r"\1\1", t)
    tokens = t.split()
    # 5. Normalisasi slang/singkatan
    expanded = []
    for tok in tokens:
        mapped = SLANG_MAP.get(tok, tok)
        expanded.extend(mapped.split())
    # 6. Stopword removal ringan (tanpa menghapus kata negasi)
    if remove_stopwords:
        expanded = [tok for tok in expanded if tok not in LIGHT_STOPWORDS]
    return " ".join(expanded)
