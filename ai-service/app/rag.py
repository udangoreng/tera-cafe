"""RAG: embedding open-source + ChromaDB (in-memory). Fallback TF-IDF jika Chroma/embedding gagal."""
import json, logging
from .config import settings
from .nlp import preprocess

log = logging.getLogger("rag")

def load_chunks():
    d = json.loads((settings.knowledge_dir / "tera_data.json").read_text(encoding="utf-8"))
    t = d["tarif_per_jam_per_meja"]
    ch = [
        f"Profil: {d['nama']} di {d['lokasi']}. Layanan: {', '.join(d['layanan'])}. Jumlah meja billiard: {d['jumlah_meja']}.",
        f"Jam operasional: {d['jam_operasional']}.",
        f"Tarif billiard per jam per meja: siang Rp{t['siang']:,} dan malam Rp{t['malam']:,}. Pembagian waktu: {d['batas_siang']}.".replace(",", "."),
    ]
    ch += [f"Aturan: {a}" for a in d["aturan"]]
    for kat in ("makanan", "minuman"):
        items = ", ".join(f"{m['nama']} Rp{m['harga']:,}".replace(",", ".") for m in d["menu"] if m["kategori"] == kat)
        ch.append(f"Menu {kat}: {items}.")
    return ch

class Retriever:
    def __init__(self):
        self.chunks = load_chunks()
        self.mode = "tfidf"
        self.col = None
        if settings.use_chroma:
            try:
                import chromadb
                from chromadb.utils.embedding_functions import DefaultEmbeddingFunction  # ONNX MiniLM (open-source)
                cli = chromadb.EphemeralClient()
                self.col = cli.get_or_create_collection("tera", embedding_function=DefaultEmbeddingFunction())
                self.col.add(ids=[str(i) for i in range(len(self.chunks))], documents=self.chunks)
                self.mode = "chromadb"
            except Exception as e:  # noqa
                log.warning("ChromaDB gagal (%s), pakai fallback TF-IDF", e)
                self.col = None
        if self.mode == "tfidf":
            from sklearn.feature_extraction.text import TfidfVectorizer
            self.vec = TfidfVectorizer(preprocessor=preprocess, ngram_range=(1, 2))
            self.mat = self.vec.fit_transform(self.chunks)

    def search(self, q: str, k: int = 3):
        if self.mode == "chromadb":
            r = self.col.query(query_texts=[q], n_results=k)
            return r["documents"][0]
        from sklearn.metrics.pairwise import cosine_similarity
        s = cosine_similarity(self.vec.transform([q]), self.mat)[0]
        return [self.chunks[i] for i in s.argsort()[::-1][:k] if s[i] > 0]
