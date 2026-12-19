"""
Smoke test offline lengkap (tanpa butuh FastAPI/Gemini API aktif):
  1. Cek loading artifact intent & sentimen
  2. Uji U12 (10 pertanyaan di luar konteks held-out) langsung ke model intent
  3. Uji U7 (contoh kalimat sentimen positif & negatif dengan negasi)
  4. Uji retrieval RAG (TF-IDF fallback / ChromaDB) pada beberapa pertanyaan U11
  5. Uji EX-2 (U18: antrean terisi, antrean kosong, weekend malam & jam 19-21)
  6. Uji EX-3 (U19: minggu berisi data vs minggu kosong)
  7. Uji EX-4 (U20: draf caption fallback tanpa mengarang diskon)
  8. Uji EX-5 (U21: tarif placeholder -> honest limitation; tarif simulasi -> budget kecil)
"""
import json
import sys
from pathlib import Path

import joblib

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "training"))

from app.business_logic import (
    build_weekly_summary_template,
    estimate_wait_time,
    fallback_promo_caption,
    recommend_packages,
)
from app.config import INTENT_CONFIDENCE_THRESHOLD, INTENT_MODEL_PATH, SENTIMENT_MODEL_PATH
from app.rag_service import TeraRAGService
from preprocessing import preprocess_text


def main():
    intent_art = joblib.load(INTENT_MODEL_PATH)
    sent_art = joblib.load(SENTIMENT_MODEL_PATH)
    rag = TeraRAGService()

    with open(ROOT / "data" / "test_cases_u11_u12.json", "r", encoding="utf-8") as f:
        tc = json.load(f)

    # 1. U12 — 10 Held-out OOD
    print("=== [U12] HELD-OUT 10 OOD QUESTIONS ===")
    ood_pass = 0
    ood_rows = []
    model = intent_art["model"]
    classes = list(model.classes_)
    for item in tc["u12_ood_10_questions_held_out"]:
        cleaned = preprocess_text(item["q"])
        probs = model.predict_proba([cleaned])[0]
        idx = int(probs.argmax())
        raw_intent = str(classes[idx])
        conf = float(probs[idx])
        final_intent = raw_intent if conf >= INTENT_CONFIDENCE_THRESHOLD else "lainnya"
        ok = (final_intent == "lainnya")
        if ok:
            ood_pass += 1
        status = "PASS" if ok else "FAIL"
        ood_rows.append({
            "id": item["id"], "q": item["q"],
            "raw_intent": raw_intent, "final_intent": final_intent,
            "confidence": round(conf, 4), "status": status,
        })
        print(f"  {item['id']} [{status}] raw={raw_intent:16s} final={final_intent:8s} conf={conf:.3f} | {item['q']}")
    print(f"  >> U12 RESULT: {ood_pass}/10 rejected politely as 'lainnya'")

    # 2. U7 — Sentimen sanity check (termasuk kalimat negasi!)
    print("\n=== [U7] SENTIMENT SANITY CHECK ===")
    s_model = sent_art["model"]
    s_classes = list(s_model.classes_)
    samples_sent = [
        ("AC di area billiard tidak dingin dan antreannya lama", "negatif"),
        ("Meja mulus banget, kasir ramah, kopi susunya enak", "positif"),
        ("Tidak mengecewakan sama sekali, pelayanan mantap", "positif"),
        ("Stik bengkok dan status meja di web belum diupdate", "negatif"),
    ]
    for txt, exp in samples_sent:
        c = preprocess_text(txt)
        p = s_model.predict_proba([c])[0]
        pred = str(s_classes[int(p.argmax())])
        conf = float(p.max())
        mark = "PASS" if pred == exp else "CHECK"
        print(f"  [{mark}] exp={exp:7s} pred={pred:7s} conf={conf:.3f} | {txt}")

    # 3. U11 — Cek Top-1 Dokumen Retrieval RAG
    print("\n=== [U11] RAG RETRIEVAL TOP-1 CHECK (mode:", rag.mode, ") ===")
    for item in tc["u11_rag_20_questions"][:6]:
        docs, mode = rag.retrieve(item["q"], top_k=2)
        print(f"  {item['id']} -> [{docs[0]['id']}] {docs[0]['title']} | Q: {item['q']}")

    # 4. U18 (EX-2)
    print("\n=== [U18 / EX-2] ESTIMASI WAKTU TUNGGU ===")
    w_full = estimate_wait_time([10, 25, 40], queue_count=3, time_slot="malam", is_weekend=True, current_hour=20)
    w_empty = estimate_wait_time([10, 25, 40], queue_count=0)
    print("  Queue=3:", w_full["estimated_wait_minutes"], "min | per_pos:", w_full["per_position"], "| notes:", len(w_full["operational_notes"]))
    print("  Queue=0: show_estimate =", w_empty["show_estimate"], "| msg =", w_empty["message"])

    # 5. U19 (EX-3)
    print("\n=== [U19 / EX-3] RINGKASAN MINGGUAN OWNER ===")
    with open(ROOT / "data" / "weekly_metrics_simulasi.json", "r", encoding="utf-8") as f:
        wm = json.load(f)
    first_key = list(wm.keys())[0]
    last_key = list(wm.keys())[-1]
    print("  Week 1:", build_weekly_summary_template(wm[first_key])["summary"])
    print("  Week 5 (kosong):", build_weekly_summary_template(wm[last_key])["summary"])

    # 6. U20 (EX-4)
    print("\n=== [U20 / EX-4] DRAF CAPTION FALLBACK ===")
    print(" ", fallback_promo_caption("instagram", "Selasa", "10:00-11:00", "Hubungi staf / cek tarif resmi").replace("\n", "\n  "))

    # 7. U21 (EX-5)
    print("\n=== [U21 / EX-5] REKOMENDASI PAKET ===")
    p_placeholder = recommend_packages(rag.kb_data, num_people=4, budget=150000, time_slot="malam", hours=2)
    print("  Placeholder KB -> can_calculate:", p_placeholder["can_calculate"], "| limitations:", p_placeholder["limitations"])

    # Simulasi bila owner sudah mengisi tarif (contoh uji logika saja: siang 25000, malam 35000)
    kb_sim = json.loads(json.dumps(rag.kb_data))
    kb_sim["tarif_structured"]["is_placeholder"] = False
    kb_sim["tarif_structured"]["malam"]["price_per_hour"] = 35000
    for m in kb_sim["structured_menu"]:
        m["is_placeholder"] = False
    p_small = recommend_packages(kb_sim, num_people=4, budget=20000, time_slot="malam", hours=2)
    print("  Budget terlalu kecil (Rp20rb, tarif uji 35rb/jam) -> within_budget:", p_small["within_budget"], "| msg:", p_small["limitations"])

    # Simpan ringkasan smoke test U12 ke artifacts
    with open(ROOT / "artifacts" / "u12_smoke_results.json", "w", encoding="utf-8") as f:
        json.dump({"passed": ood_pass, "total": 10, "threshold": INTENT_CONFIDENCE_THRESHOLD, "results": ood_rows}, f, indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
