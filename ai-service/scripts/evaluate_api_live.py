"""
Uji live endpoint FastAPI (U11 20 RAG, U12 10 OOD, U13 invalid input) dan ekspor CSV siap tempel ke Google Sheets.
Cara pakai:
  python scripts/evaluate_api_live.py --base-url http://127.0.0.1:8000 --api-key ""
"""
import argparse
import csv
import json
from pathlib import Path
import httpx

ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--api-key", default="")
    parser.add_argument("--out", default="artifacts/live_eval_results.csv")
    args = parser.parse_args()

    headers = {"Content-Type": "application/json"}
    if args.api_key:
        headers["X-Internal-API-Key"] = args.api_key

    with open(ROOT / "data" / "test_cases_u11_u12.json", "r", encoding="utf-8") as f:
        tc = json.load(f)

    rows = []
    with httpx.Client(timeout=20.0) as client:
        # U11: 20 pertanyaan RAG
        for item in tc["u11_rag_20_questions"]:
            r = client.post(f"{args.base_url}/chat", json={"message": item["q"]}, headers=headers)
            data = r.json() if r.status_code == 200 else {"error": r.text}
            rows.append({
                "id": item["id"],
                "group": "U11",
                "input": item["q"],
                "http_status": r.status_code,
                "intent": data.get("intent", ""),
                "confidence": data.get("confidence", ""),
                "used_fallback": data.get("used_fallback", ""),
                "reply": data.get("reply", data.get("error", "")),
            })

        # U12: 10 pertanyaan OOD
        for item in tc["u12_ood_10_questions_held_out"]:
            r = client.post(f"{args.base_url}/chat", json={"message": item["q"]}, headers=headers)
            data = r.json() if r.status_code == 200 else {"error": r.text}
            rows.append({
                "id": item["id"],
                "group": "U12",
                "input": item["q"],
                "http_status": r.status_code,
                "intent": data.get("intent", ""),
                "confidence": data.get("confidence", ""),
                "used_fallback": data.get("used_fallback", ""),
                "reply": data.get("reply", data.get("error", "")),
            })

        # U13: Input kosong & terlalu panjang
        for tid, payload in [("U13-EMPTY", {"message": ""}), ("U13-LONG", {"message": "a" * 600})]:
            r = client.post(f"{args.base_url}/chat", json=payload, headers=headers)
            rows.append({
                "id": tid,
                "group": "U13",
                "input": f"len={len(payload['message'])}",
                "http_status": r.status_code,
                "intent": "",
                "confidence": "",
                "used_fallback": "",
                "reply": r.text[:250],
            })

    out_path = ROOT / args.out
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)
    print(f"Tersimpan {len(rows)} hasil uji ke: {out_path}")


if __name__ == "__main__":
    main()
