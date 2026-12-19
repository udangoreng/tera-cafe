"""Pencarian informasi dari basis pengetahuan Tera Cafe (data/knowledge/tera_cafe.md).

Versi ini memakai TF-IDF (tanpa unduhan model). Untuk side quest RAG penuh,
ganti dengan model embedding + vector database (ChromaDB) di berkas ini.
"""
import re
from functools import lru_cache
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.preprocess import normalize_text

KB_PATH = Path(__file__).resolve().parent.parent / "data" / "knowledge" / "tera_cafe.md"
MIN_SCORE = 0.08


@lru_cache(maxsize=1)
def _index():
    raw = KB_PATH.read_text(encoding="utf-8")
    chunks = []
    for block in re.split(r"^## ", raw, flags=re.M):
        block = block.strip()
        if not block:
            continue
        cid, _, body = block.partition("\n")
        chunks.append({"id": cid.strip(), "text": body.strip()})
    vec = TfidfVectorizer(preprocessor=normalize_text, ngram_range=(1, 2), sublinear_tf=True)
    matrix = vec.fit_transform([c["text"] for c in chunks])
    return chunks, vec, matrix


def search(question: str, k: int = 2) -> list[dict]:
    chunks, vec, matrix = _index()
    scores = cosine_similarity(vec.transform([question]), matrix)[0]
    order = scores.argsort()[::-1][:k]
    return [{**chunks[i], "score": float(scores[i])} for i in order if scores[i] >= MIN_SCORE]
