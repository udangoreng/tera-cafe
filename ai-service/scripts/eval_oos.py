
"""AI-7 / U12: uji 10 pertanyaan di luar konteks -> docs/oos_result.md.

Jalankan:
python -m scripts.eval_oos
"""

import os
os.environ["USE_CHROMA"] = "false"

from pathlib import Path
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


# Direktori utama ai-service
R = Path(__file__).resolve().parent.parent


# Header autentikasi API
headers = {
    "x-api-key": settings.service_api_key
}


# Memuat 10 pertanyaan OOS
qs = [
    q.strip()
    for q in (R / "data/eval/oos_10.txt")
    .read_text(encoding="utf-8")
    .splitlines()
    if q.strip()
]


rows = []
ok = 0
errors = 0


# Menjalankan pengujian
with TestClient(app) as c:

    for i, q in enumerate(qs, start=1):

        response = c.post(
            "/chat",
            json={"message": q},
            headers=headers
        )

        # Pemeriksaan HTTP status
        if response.status_code != 200:
            errors += 1

            print(
                f"[ERROR] Pertanyaan {i}: "
                f"HTTP {response.status_code}"
            )
            print(response.text)

            rows.append(
                f"| {q} | ERROR | HTTP {response.status_code} |"
            )
            continue

        # Membaca response JSON
        r = response.json()

        # Pemeriksaan struktur response
        if "action" not in r:
            errors += 1

            print(
                f"[ERROR] Pertanyaan {i}: "
                "response tidak memiliki key 'action'"
            )
            print(r)

            rows.append(
                f"| {q} | ERROR | Response tidak memiliki action |"
            )
            continue

        # Evaluasi hasil penolakan
        good = r["action"] == "refused"

        if good:
            ok += 1

        intent = r.get("intent", "-")
        confidence = r.get("confidence", "-")

        result = "DITOLAK" if good else "LOLOS (gagal)"

        rows.append(
            f"| {q} | {intent} ({confidence}) | {result} |"
        )

        print(
            f"[{i}/{len(qs)}] {result}: {q}"
        )


# Membuat laporan Markdown
md = (
    "# Hasil uji 10 pertanyaan di luar konteks (U12)\n\n"
    f"Total pertanyaan: **{len(qs)}**\n\n"
    f"Berhasil ditolak: **{ok}/{len(qs)}**\n\n"
    f"Gagal/error: **{len(qs) - ok}/{len(qs)}**\n\n"
    f"Error request: **{errors}**\n\n"
    "| Pertanyaan | Intent | Hasil |\n"
    "|---|---|---|\n"
    + "\n".join(rows)
)


# Menyimpan hasil evaluasi
docs = R / "docs"
docs.mkdir(exist_ok=True)

output = docs / "oos_result.md"
output.write_text(md, encoding="utf-8")


# Menampilkan hasil
print("\n" + "=" * 50)
print(md)
print("=" * 50)

print(f"\nHasil evaluasi tersimpan di: {output}")
