"""Menguji asisten (/ask) pada dua kumpulan pertanyaan dan menulis hasilnya ke docs/.

    python -m scripts.evaluate_assistant

1) data/eval/out_of_context.txt  -> harus ditolak (routed_to = refusal)
2) data/eval/qa_tarif_aturan.csv -> jawaban harus memuat teks yang diharapkan

Pengujian ini memakai jawaban dari dokumen (tanpa API generatif) agar hasilnya konsisten.
Jalankan ulang dengan GEMINI_API_KEY dan GEMINI_MODEL terisi untuk menguji jawaban generatif.
"""
import csv
import os
from pathlib import Path

import pandas as pd
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
use_generation = bool(os.getenv("GEMINI_API_KEY") and os.getenv("GEMINI_MODEL"))


def ask(text):
    return client.post("/ask", json={"text": text}).json()


train_texts = set(pd.read_csv("data/intent.csv")["text"].str.lower())
ooc = [l.strip() for l in Path("data/eval/out_of_context.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
overlap = [q for q in ooc if q.lower() in train_texts]
assert not overlap, f"pertanyaan uji ada di data latih: {overlap}"

lines = ["# Hasil uji asisten", "", f"Mode jawaban: {'API generatif' if use_generation else 'dokumen (tanpa API generatif)'}", ""]

rows, ok = [], 0
for q in ooc:
    r = ask(q)
    passed = r["routed_to"] == "refusal"
    ok += passed
    rows.append((q, r["intent"], r["routed_to"], "lulus" if passed else "gagal"))
lines += [f"## Uji pertanyaan di luar konteks: {ok} dari {len(ooc)} ditolak", "",
          "| Pertanyaan | Intent terdeteksi | Arah | Hasil |", "| --- | --- | --- | --- |"]
lines += [f"| {q} | {i} | {a} | {h} |" for q, i, a, h in rows]

qa = list(csv.DictReader(open("data/eval/qa_tarif_aturan.csv", encoding="utf-8")))
rows, ok2 = [], 0
for item in qa:
    r = ask(item["question"])
    passed = item["expected_contains"].lower() in r["answer"].lower()
    ok2 += passed
    rows.append((item["question"], item["expected_contains"], r["intent"], "lulus" if passed else "gagal"))
pct = 100 * ok2 / len(qa)
lines += ["", f"## Uji menu, tarif, dan aturan: {ok2} dari {len(qa)} sesuai ({pct:.0f}%)", "",
          "| Pertanyaan | Harus memuat | Intent terdeteksi | Hasil |", "| --- | --- | --- | --- |"]
lines += [f"| {q} | {e} | {i} | {h} |" for q, e, i, h in rows]
lines += ["", "Catatan: pertanyaan uji ditulis tim dan tidak ada di data latih; jumlahnya kecil sehingga hasil hanya indikatif."]
Path("docs/hasil-uji-asisten.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"di luar konteks: {sum(1 for r in rows if False)}")
print(open("docs/hasil-uji-asisten.md", encoding="utf-8").read())
