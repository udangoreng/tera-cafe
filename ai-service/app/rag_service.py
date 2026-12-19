"""
Layanan RAG (AI-6):
  1. Utama: ChromaDB vector database (jika library tersedia & dapat diinisialisasi).
  2. Cadangan otomatis: TF-IDF cosine similarity (scikit-learn) langsung terhadap
     tera_knowledge_base.json agar ringan & anti-crash di Render free tier.
"""
import json
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.config import CHROMA_DB_PATH, KNOWLEDGE_BASE_PATH


class TeraRAGService:
    def __init__(self, kb_path: str = KNOWLEDGE_BASE_PATH, chroma_path: str = CHROMA_DB_PATH):
        self.kb_path = Path(kb_path)
        self.chroma_path = chroma_path
        self.kb_data = self._load_kb()
        self.documents: List[Dict] = self.kb_data.get("documents", [])
        self.collection = None
        self.mode = "tfidf_fallback"
        self._vectorizer = None
        self._tfidf_matrix = None
        self._init_tfidf_index()
        self._init_chromadb()

    def _load_kb(self) -> Dict:
        if not self.kb_path.exists():
            return {"documents": [], "tarif_structured": {}, "structured_menu": []}
        with open(self.kb_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def _init_tfidf_index(self):
        if not self.documents:
            return
        corpus = [f"{d.get('title', '')} {d.get('category', '')} {d.get('content', '')}" for d in self.documents]
        self._vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
        self._tfidf_matrix = self._vectorizer.fit_transform(corpus)

    def _init_chromadb(self):
        if not self.documents:
            return
        try:
            import chromadb

            client = chromadb.PersistentClient(path=self.chroma_path)
            self.collection = client.get_or_create_collection(name="tera_cafe_kb")
            ids = [d["id"] for d in self.documents]
            texts = [f"{d['title']}\n{d['content']}" for d in self.documents]
            metadatas = [{"category": d.get("category", "umum"), "title": d.get("title", "")} for d in self.documents]
            self.collection.upsert(ids=ids, documents=texts, metadatas=metadatas)
            self.mode = "chromadb"
        except Exception:
            self.collection = None
            self.mode = "tfidf_fallback"

    def retrieve(self, query: str, top_k: int = 3) -> Tuple[List[Dict], str]:
        if not self.documents:
            return [], self.mode

        if self.collection is not None:
            try:
                res = self.collection.query(query_texts=[query], n_results=min(top_k, len(self.documents)))
                docs = res.get("documents", [[]])[0]
                metas = res.get("metadatas", [[]])[0]
                ids = res.get("ids", [[]])[0]
                results = [
                    {
                        "id": ids[i] if i < len(ids) else f"doc-{i}",
                        "title": (metas[i] or {}).get("title", ""),
                        "content": docs[i],
                    }
                    for i in range(len(docs))
                ]
                return results, "chromadb"
            except Exception:
                pass

        # Fallback: TF-IDF cosine similarity (lebih akurat dari overlap token murni)
        if self._vectorizer is not None and self._tfidf_matrix is not None:
            q_vec = self._vectorizer.transform([query])
            sims = cosine_similarity(q_vec, self._tfidf_matrix).ravel()
            top_idx = np.argsort(sims)[::-1][:top_k]
            results = []
            for idx in top_idx:
                d = self.documents[int(idx)]
                results.append({
                    "id": d["id"],
                    "title": d.get("title", ""),
                    "content": d.get("content", ""),
                    "score": round(float(sims[int(idx)]), 4),
                })
            return results, "tfidf_fallback"

        return [], "empty"


def build_rag_prompt(user_message: str, retrieved_docs: List[Dict]) -> str:
    """Prompt terstruktur + few-shot anti-halusinasi (AI-6)."""
    context_block = "\n\n".join(
        [f"[{i+1}] {d['title']}\n{d['content']}" for i, d in enumerate(retrieved_docs)]
    ) or "Tidak ada konteks relevan."

    return f"""Kamu adalah Asisten Virtual resmi Tera Cafe & Billiard (Magetan).

ATURAN KETAT:
1. Jawab HANYA berdasarkan KONTEKS RESMI di bawah ini.
2. JANGAN mengarang harga, menu, jam buka, diskon, atau aturan di luar konteks.
3. Jika ada tanda [KONFIRMASI_OWNER] atau info belum tersedia, sampaikan jujur bahwa informasi tersebut sedang menunggu konfirmasi staf/owner Tera Cafe.
4. Gaya bahasa: ramah, singkat (maksimal 4 kalimat), jelas, Bahasa Indonesia santai sopan.

CONTOH GAYA JAWABAN (FEW-SHOT):
User: "Kalau telat giliran berapa menit?"
Asisten: "Toleransi keterlambatan di Tera Cafe & Billiard maksimal 10 menit ya. Jika lewat dari 10 menit, giliran otomatis diberikan ke antrean berikutnya supaya antrean tetap tertib."

User: "Bisa pesan kopi langsung lewat web?"
Asisten: "Maaf, website Tera Cafe & Billiard saat ini hanya untuk cek meja, booking, waiting list, info menu, dan kritik saran anonim—belum melayani pemesanan makanan/minuman atau pembayaran online."

KONTEKS RESMI:
{context_block}

PERTANYAAN CUSTOMER:
{user_message}

JAWABAN ASISTEN:"""
