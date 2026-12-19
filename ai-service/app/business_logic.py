"""
Logika deterministik untuk fitur tambahan EX-2, EX-3, EX-4, dan EX-5 (A26-CS076).
Seluruh perhitungan angka dikerjakan di Python (LLM hanya merapikan bahasa)
agar tidak ada angka karangan atau halusinasi harga.
"""
import heapq
import math
from typing import Dict, List, Optional

from app.config import (
    DEFAULT_AVG_DURATION_MINUTES,
    LATE_TOLERANCE_MINUTES,
    MALAM_AVG_DURATION_MINUTES,
    SIANG_AVG_DURATION_MINUTES,
    TOTAL_TABLES,
    WEEKDAY_AVG_DURATION_MINUTES,
    WEEKEND_AVG_DURATION_MINUTES,
)


def resolve_default_duration(
    time_slot: Optional[str] = None,
    is_weekend: Optional[bool] = None,
) -> int:
    """
    Pilih estimasi rata-rata durasi sewa (menit) sesuai data operasional lapangan:
      - Weekend: 2,5-3 jam -> 165 menit
      - Hari kerja siang: 1-2 jam -> 90 menit
      - Hari kerja malam: 2 jam -> 120 menit
      - Hari kerja umum: 1,5-2 jam -> 105 menit
      - Default global: 2 jam -> 120 menit
    """
    if is_weekend is True:
        return WEEKEND_AVG_DURATION_MINUTES
    if is_weekend is False:
        if time_slot == "siang":
            return SIANG_AVG_DURATION_MINUTES
        if time_slot == "malam":
            return MALAM_AVG_DURATION_MINUTES
        return WEEKDAY_AVG_DURATION_MINUTES
    if time_slot == "siang":
        return SIANG_AVG_DURATION_MINUTES
    if time_slot == "malam":
        return MALAM_AVG_DURATION_MINUTES
    return DEFAULT_AVG_DURATION_MINUTES


# --- EX-2: Estimasi Waktu Tunggu Waiting List ---
def estimate_wait_time(
    tables_remaining_minutes: List[int],
    queue_count: int,
    avg_duration_minutes: Optional[int] = None,
    total_tables: int = TOTAL_TABLES,
    target_position: Optional[int] = None,
    time_slot: Optional[str] = None,
    is_weekend: Optional[bool] = None,
    current_hour: Optional[int] = None,
) -> Dict:
    """
    Simulasi min-heap atas 3 meja billiard.
    - Jika antrean kosong (queue_count <= 0): estimasi tidak ditampilkan.
    - Jika avg_duration_minutes tidak diisi, otomatis mengikuti benchmark operasional.
    """
    if queue_count <= 0:
        return {
            "show_estimate": False,
            "queue_count": 0,
            "avg_duration_used_minutes": None,
            "estimated_wait_minutes": None,
            "per_position": [],
            "operational_notes": [],
            "message": "Belum ada antrean saat ini.",
        }

    avg_dur = (
        max(30, int(avg_duration_minutes))
        if avg_duration_minutes is not None
        else resolve_default_duration(time_slot=time_slot, is_weekend=is_weekend)
    )

    heap = [max(0, int(m)) for m in tables_remaining_minutes[:total_tables]]
    while len(heap) < total_tables:
        heap.append(0)
    heapq.heapify(heap)

    per_position = []
    for pos in range(1, queue_count + 1):
        earliest_free = heapq.heappop(heap)
        per_position.append({"position": pos, "estimated_wait_minutes": earliest_free})
        heapq.heappush(heap, earliest_free + avg_dur)

    chosen_pos = target_position if target_position is not None else queue_count
    chosen_wait = next(
        (item["estimated_wait_minutes"] for item in per_position if item["position"] == chosen_pos),
        None,
    )

    notes = []
    if current_hour is not None and 19 <= current_hour <= 21:
        notes.append(
            f"Jam {current_hour:02d}:00 termasuk jam rawan keterlambatan (~20% pelanggan telat >{LATE_TOLERANCE_MINUTES} menit pada 19:00-21:00); giliran yang terlambat akan langsung dialihkan ke antrean berikutnya."
        )
    if is_weekend and time_slot == "malam":
        notes.append("Historis lapangan menunjukkan antrean weekend malam umumnya 30-60 menit.")
    elif chosen_wait and chosen_wait > 0:
        notes.append("Historis lapangan saat ketiga meja penuh umumnya menunggu 15-30 menit (hari biasa).")

    msg = (
        f"Meja tersedia, Anda bisa segera bermain (toleransi keterlambatan {LATE_TOLERANCE_MINUTES} menit)."
        if chosen_wait == 0
        else f"Perkiraan waktu tunggu posisi antrean ke-{chosen_pos} sekitar {chosen_wait} menit (asumsi rata-rata durasi main {avg_dur} menit)."
    )

    return {
        "show_estimate": True,
        "queue_count": queue_count,
        "target_position": chosen_pos,
        "avg_duration_used_minutes": avg_dur,
        "estimated_wait_minutes": chosen_wait,
        "per_position": per_position,
        "operational_notes": notes,
        "message": msg,
    }


# --- EX-5: Rekomendasi Paket Main & Makan ---
def recommend_packages(
    kb_data: Dict,
    num_people: int,
    budget: int,
    time_slot: str,
    hours: int = 2,
) -> Dict:
    tarif_info = kb_data.get("tarif_structured", {})
    menu_items = kb_data.get("structured_menu", [])
    slot_info = tarif_info.get(time_slot, {})
    price_per_hour = slot_info.get("price_per_hour")
    max_per_table = max(1, int(tarif_info.get("max_players_per_table", 4)))
    tables_needed = math.ceil(num_people / max_per_table)

    data_incomplete = bool(
        tarif_info.get("is_placeholder")
        or price_per_hour is None
        or not menu_items
        or any(item.get("is_placeholder") for item in menu_items)
    )

    limitations = []
    if price_per_hour is None:
        limitations.append(
            f"Tarif billiard slot '{time_slot}' belum dikonfirmasi owner sehingga total biaya main belum dapat dihitung akurat."
        )
        if menu_items:
            limitations.append(
                "Daftar menu saat ini juga masih berlabel simulasi/menunggu konfirmasi harga terbaru dari flipbook resmi Tera Cafe."
            )
        return {
            "can_calculate": False,
            "data_incomplete": True,
            "within_budget": False,
            "tables_needed": tables_needed,
            "hours": hours,
            "limitations": limitations,
            "packages": [],
            "message": " ".join(limitations),
        }

    if data_incomplete:
        limitations.append(
            "Sebagian data tarif/menu masih berupa data simulasi; pastikan harga final ke staf/kasir Tera Cafe."
        )

    billiard_cost = int(price_per_hour) * tables_needed * hours
    drinks = sorted([m for m in menu_items if m.get("category") == "minuman"], key=lambda x: x["price"])
    foods = sorted([m for m in menu_items if m.get("category") == "makanan"], key=lambda x: x["price"])

    packages = [
        {
            "name": "Paket Main Hemat",
            "items": [
                {"item": f"{tables_needed} meja billiard ({time_slot}, {hours} jam)", "qty": 1, "subtotal": billiard_cost}
            ],
            "total_price": billiard_cost,
            "within_budget": billiard_cost <= budget,
        }
    ]

    if drinks:
        d = drinks[0]
        drink_total = int(d["price"]) * num_people
        packages.append({
            "name": "Paket Main + Minum",
            "items": [
                {"item": f"{tables_needed} meja billiard ({time_slot}, {hours} jam)", "qty": 1, "subtotal": billiard_cost},
                {"item": d["name"], "qty": num_people, "subtotal": drink_total},
            ],
            "total_price": billiard_cost + drink_total,
            "within_budget": (billiard_cost + drink_total) <= budget,
        })

    if drinks and foods:
        d, f_item = drinks[0], foods[0]
        food_qty = math.ceil(num_people / 2)
        drink_total = int(d["price"]) * num_people
        food_total = int(f_item["price"]) * food_qty
        total = billiard_cost + drink_total + food_total
        packages.append({
            "name": "Paket Nongkrong Lengkap",
            "items": [
                {"item": f"{tables_needed} meja billiard ({time_slot}, {hours} jam)", "qty": 1, "subtotal": billiard_cost},
                {"item": d["name"], "qty": num_people, "subtotal": drink_total},
                {"item": f_item["name"], "qty": food_qty, "subtotal": food_total},
            ],
            "total_price": total,
            "within_budget": total <= budget,
        })

    valid = [p for p in packages if p["within_budget"]]
    cheapest = min(packages, key=lambda p: p["total_price"])

    if not valid:
        diff = cheapest["total_price"] - budget
        limitations.append(
            f"Budget Rp{budget:,} belum cukup untuk paket termurah (Rp{cheapest['total_price']:,}, kurang Rp{diff:,}). "
            "Pertimbangkan mengurangi durasi bermain (mis. dari 2 jam jadi 1 jam) atau datang saat jam siang."
        )

    return {
        "can_calculate": True,
        "data_incomplete": data_incomplete,
        "within_budget": len(valid) > 0,
        "tables_needed": tables_needed,
        "hours": hours,
        "limitations": limitations,
        "packages": valid if valid else [cheapest],
    }


# --- EX-3: Ringkasan Mingguan Owner ---
def build_weekly_summary_template(metrics: Dict) -> Dict:
    """Hanya memakai angka input dasbor; minggu kosong -> 'Belum ada data untuk minggu yang dipilih.'"""
    total_sessions = int(metrics.get("total_sessions", 0))
    pos = int(metrics.get("feedback_positive", 0))
    neg = int(metrics.get("feedback_negative", 0))
    total_feedback = pos + neg

    if total_sessions == 0 and total_feedback == 0:
        return {
            "has_data": False,
            "summary": "Belum ada data untuk minggu yang dipilih.",
            "source_numbers": metrics,
        }

    period = metrics.get("period_label", "Minggu ini")
    peak_day = metrics.get("peak_day", "-")
    peak_hour = metrics.get("peak_hour", "-")
    quiet_hour = metrics.get("quiet_hour", "-")
    top_table = metrics.get("top_table", "-")
    avg_dur = metrics.get("avg_duration_minutes", 0)
    late_pct = metrics.get("late_rate_percent", 0)
    full_pct = metrics.get("full_hours_percent", None)

    full_part = f" Proporsi jam penuh (3 meja terisi): {full_pct}%." if full_pct is not None else ""
    summary_text = (
        f"Ringkasan {period} — Total sesi main tercatat: {total_sessions} sesi. "
        f"Waktu paling ramai: {peak_day} pukul {peak_hour}, jam paling sepi: {quiet_hour}. "
        f"Meja paling sering dipakai: {top_table}, rata-rata durasi main: {avg_dur} menit, "
        f"persentase giliran terlambat (>{LATE_TOLERANCE_MINUTES} menit): {late_pct}%.{full_part} "
        f"Feedback anonim masuk: {total_feedback} ({pos} positif, {neg} negatif)."
    )
    return {"has_data": True, "summary": summary_text, "source_numbers": metrics}


def build_weekly_summary_prompt(base_summary: Dict) -> str:
    return f"""Rapikan ringkasan mingguan untuk owner Tera Cafe & Billiard dalam 3-4 kalimat Bahasa Indonesia yang profesional dan ringkas.
ATURAN:
1. WAJIB pertahankan SEMUA angka persis seperti di teks sumber.
2. DILARANG menambahkan angka, persentase, atau fakta di luar teks sumber.
3. Akhiri dengan 1 saran operasional singkat terkait jam sepi atau keterlambatan >10 menit.

TEKS SUMBER:
{base_summary['summary']}"""


# --- EX-4: Draf Caption Promo Jam Sepi Instagram/Threads ---
def build_promo_caption_prompt(
    platform: str,
    quiet_day: str,
    quiet_hour: str,
    tariff_label: str,
    promo_note: Optional[str] = None,
) -> str:
    promo_text = promo_note.strip() if promo_note else "[Belum ada diskon khusus — fokus ajak main santai tanpa antre]"
    return f"""Buat 1 draf caption promo {platform.upper()} untuk Tera Cafe & Billiard (Magetan).

DATA RESMI:
- Slot jam sepi (dari dasbor): {quiet_day}, {quiet_hour}
- Informasi tarif resmi: {tariff_label}
- Catatan promo dari owner: {promo_text}
- Keunggulan yang boleh disebut: 3 meja billiard nyaman, makanan & minuman, photobooth, cek meja & booking lewat website tanpa ribet antre.

ATURAN:
1. DILARANG mengarang harga, diskon persen, atau voucher jika tidak tertulis di DATA RESMI.
2. Ajak pelanggan cek status meja lewat website sebelum datang.
3. Gaya santai ramah anak muda/pelajar/pegawai, maksimal 6 baris, sertakan 3-5 hashtag relevan."""


def fallback_promo_caption(
    platform: str,
    quiet_day: str,
    quiet_hour: str,
    tariff_label: str,
    promo_note: Optional[str] = None,
) -> str:
    promo_line = f"Info promo: {promo_note}\n" if promo_note else ""
    return (
        f"Pengen main billiard santai tanpa nunggu lama di Tera Cafe & Billiard Magetan?\n"
        f"Waktu paling lega buat mampir: {quiet_day}, jam {quiet_hour}.\n"
        f"Info tarif: {tariff_label}\n"
        f"{promo_line}"
        f"Cek ketersediaan 3 meja & booking dulu lewat website biar langsung gas main!\n"
        f"#TeraCafeAndBilliard #BilliardMagetan #NongkrongMagetan"
    )
