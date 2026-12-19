"""EX-5: rekomendasi paket main + makan (deterministik dari data, LLM hanya merapikan bahasa)."""
import json, re
from .config import settings

def _data():
    return json.loads((settings.knowledge_dir / "tera_data.json").read_text(encoding="utf-8"))

def parse_people_budget(text: str):
    t = text.lower()
    people = None
    m = re.search(r"(\d+)\s*(orang|org)", t)
    if m:
        people = int(m.group(1)); t = t.replace(m.group(0), " ")
    budget = None
    m = re.search(r"(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(rb|ribu|k|jt|juta)?", t)
    if m:
        n = float(re.sub(r"[.,]", "", m.group(1))); u = m.group(2)
        if u in ("jt", "juta"): n *= 1_000_000
        elif u in ("rb", "ribu", "k") or n < 1000: n *= 1000
        budget = int(n)
    return people, budget

def recommend(people: int, budget: int, hours: float = 1.0, period: str = "malam"):
    d = _data()
    rate = d["tarif_per_jam_per_meja"][period]
    table = int(rate * hours)
    base = {"people": people, "budget": budget, "hours": hours, "period": period, "table_cost": table,
            "data_note": "Berdasarkan data menu/tarif yang tersedia di sistem (bisa belum lengkap)."}
    if table > budget:
        return {**base, "feasible": False, "items": [], "total": table,
                "message": f"Budget Rp{budget:,} belum cukup untuk sewa meja {hours:g} jam (Rp{table:,}). Coba kurangi durasi atau naikkan budget.".replace(",", ".")}
    per = (budget - table) // max(people, 1)
    foods = sorted([m for m in d["menu"] if m["kategori"] == "makanan"], key=lambda x: -x["harga"])
    drinks = sorted([m for m in d["menu"] if m["kategori"] == "minuman"], key=lambda x: -x["harga"])
    best = None
    for f in [None] + foods:
        for dr in [None] + drinks:
            c = (f["harga"] if f else 0) + (dr["harga"] if dr else 0)
            if c <= per and (best is None or c > best[0]):
                best = (c, f, dr)
    items, total = [], table
    if best and best[0] > 0:
        for it in (best[1], best[2]):
            if it:
                items.append({"nama": it["nama"], "qty": people, "harga": it["harga"], "subtotal": it["harga"] * people})
        total += best[0] * people
    msg = f"Sewa meja {hours:g} jam Rp{table:,}" + ("".join(f" + {i['qty']}x {i['nama']}" for i in items) if items else " (sisa budget belum cukup untuk menu)") + f" = total Rp{total:,}."
    return {**base, "feasible": True, "items": items, "total": total, "message": msg.replace(",", ".")}
