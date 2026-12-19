"""AI-7 / U12: uji 10 pertanyaan di luar konteks -> docs/oos_result.md. Jalankan: python -m scripts.eval_oos"""
import os
os.environ["USE_CHROMA"] = "false"
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
R = Path(__file__).resolve().parent.parent
qs = [q.strip() for q in (R / "data/eval/oos_10.txt").read_text(encoding="utf-8").splitlines() if q.strip()]
rows, ok = [], 0
with TestClient(app) as c:
    for q in qs:
        r = c.post("/chat", json={"message": q}).json(); good = r["action"] == "refused"; ok += good
        rows.append(f"| {q} | {r['intent']} ({r['confidence']}) | {'DITOLAK' if good else 'LOLOS (gagal)'} |")
md = f"# Hasil uji 10 pertanyaan di luar konteks (U12)\n\nBerhasil ditolak: **{ok}/{len(qs)}**\n\n| Pertanyaan | Intent | Hasil |\n|---|---|---|\n" + "\n".join(rows)
(R / "docs/oos_result.md").write_text(md, encoding="utf-8"); print(md)
