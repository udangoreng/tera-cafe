"""
Generator data simulasi operasional Tera Cafe & Billiard (Magetan) — A26-CS076.
Dikalibrasi dari informasi operasional lapangan yang diberikan tim/owner (BUKAN data transaksi kasir nyata):
  - Jumlah meja: 3 meja (Meja 1, Meja 2, Meja 3)
  - Asumsi jam buka (simulasi, dapat diubah): 10:00 - 24:00 (14 jam/hari; Siang 10:00-17:00, Malam 17:00-24:00)
  - Target rata-rata lama main:
      * Overall: ~2 jam (120 menit)
      * Siang: 1-2 jam (60-120 menit)
      * Malam: ~2 jam (120 menit)
      * Hari kerja (Sen-Jum): 1,5-2 jam (90-120 menit)
      * Weekend (Sab-Min): 2,5-3 jam (150-180 menit)
  - Target customer telat >10 menit: ~20%, paling sering jam 19:00-21:00
  - Target meja penuh & ngantri: ~30% dari total jam buka semua 3 meja terisi penuh
      * Tunggu rata-rata saat penuh (normal): 15-30 menit
      * Weekend malam saat penuh: 30-60 menit
"""
import json
from datetime import date, timedelta
from pathlib import Path
import numpy as np
import pandas as pd

SEED = 42
OPEN_HOUR = 10
CLOSE_HOUR = 24  # eksklusif -> slot 10..23 (14 jam/hari)
NIGHT_START_HOUR = 17
TOTAL_TABLES = 3
NUM_DAYS = 28  # 4 minggu penuh (23 Nov 2026 - 20 Des 2026)
START_DATE = date(2026, 11, 23)  # Senin

DAY_NAMES_ID = {
    0: "Senin", 1: "Selasa", 2: "Rabu", 3: "Kamis",
    4: "Jumat", 5: "Sabtu", 6: "Minggu",
}


def sample_duration(rng: np.random.Generator, is_weekend: bool, start_hour: int) -> int:
    """Sampling durasi sewa (menit) sesuai profil operasional yang diberikan."""
    is_night = start_hour >= NIGHT_START_HOUR
    if is_weekend:
        if is_night:
            # Weekend malam: 2,5-3 jam (150-180 menit)
            return int(rng.choice([150, 165, 180], p=[0.25, 0.30, 0.45]))
        else:
            # Weekend siang: dominan 2-2,5 jam (menjembatani siang & weekend)
            return int(rng.choice([120, 150, 180], p=[0.20, 0.55, 0.25]))
    else:
        if is_night:
            # Weekday malam: dominan ~2 jam (105-120 menit)
            return int(rng.choice([90, 105, 120], p=[0.15, 0.25, 0.60]))
        else:
            # Weekday siang: 1-2 jam (dominan 1,5 jam supaya weekday avg 1,5-2 jam & siang 1-2 jam)
            return int(rng.choice([60, 75, 90, 105, 120], p=[0.20, 0.15, 0.35, 0.15, 0.15]))


def target_full_probability(is_weekend: bool, hour: int) -> float:
    """Probabilitas memicu 3 meja penuh serentak (sudah memperhitungkan spillover sesi sebelumnya)."""
    if is_weekend:
        if 19 <= hour <= 22:
            return 0.80
        elif 17 <= hour <= 18:
            return 0.58
        elif 14 <= hour <= 16:
            return 0.25
        else:
            return 0.03
    else:
        if 19 <= hour <= 21:
            return 0.54
        elif hour == 22:
            return 0.18
        elif 17 <= hour <= 18:
            return 0.24
        elif 14 <= hour <= 16:
            return 0.08
        else:
            return 0.0


def target_late_probability(hour: int, is_weekend: bool) -> float:
    """Probabilitas sesi terlambat >10 menit. Puncak di 19:00-21:00; rata-rata overall ~20%."""
    if 19 <= hour <= 21:
        return 0.44 if is_weekend else 0.40
    elif hour in (18, 22):
        return 0.20
    elif 15 <= hour <= 17:
        return 0.11
    else:
        return 0.06


def generate(out_dir: Path = Path("data")):
    rng = np.random.default_rng(SEED)
    out_dir.mkdir(parents=True, exist_ok=True)

    hourly_rows = []
    session_rows = []
    session_counter = 1
    hours_per_day = CLOSE_HOUR - OPEN_HOUR

    for d_idx in range(NUM_DAYS):
        cur_date = START_DATE + timedelta(days=d_idx)
        week_num = (d_idx // 7) + 1
        wk_start = START_DATE + timedelta(days=(week_num - 1) * 7)
        wk_end = START_DATE + timedelta(days=week_num * 7 - 1)
        week_label = f"Minggu {week_num} ({wk_start.strftime('%d %b')} - {wk_end.strftime('%d %b %Y')})"
        iso_week = f"{cur_date.isocalendar().year}-W{cur_date.isocalendar().week:02d}"
        weekday = cur_date.weekday()
        is_weekend = weekday >= 5
        day_name = DAY_NAMES_ID[weekday]

        total_day_mins = hours_per_day * 60
        table_occupied_matrix = np.zeros((TOTAL_TABLES, hours_per_day), dtype=int)
        hourly_wait_sum = np.zeros(hours_per_day, dtype=float)
        hourly_queue_cnt = np.zeros(hours_per_day, dtype=int)
        hourly_late_cnt = np.zeros(hours_per_day, dtype=int)

        for h_offset, hour in enumerate(range(OPEN_HOUR, CLOSE_HOUR)):
            cur_occ = int(table_occupied_matrix[:, h_offset].sum())
            p_full = target_full_probability(is_weekend, hour)

            if cur_occ == TOTAL_TABLES:
                target_occ = 3
            elif rng.random() < p_full and hour <= 22:
                target_occ = 3
            else:
                if hour < 13 and not is_weekend:
                    target_occ = int(rng.choice([0, 1, 2], p=[0.48, 0.40, 0.12]))
                elif 13 <= hour < 17:
                    target_occ = int(rng.choice([0, 1, 2], p=[0.22, 0.46, 0.32]))
                elif hour == 23:
                    target_occ = int(rng.choice([0, 1, 2], p=[0.40, 0.35, 0.25]))
                else:
                    target_occ = int(rng.choice([1, 2], p=[0.35, 0.65]))

            free_tables = [t for t in range(TOTAL_TABLES) if table_occupied_matrix[t, h_offset] == 0]
            rng.shuffle(free_tables)

            while cur_occ < target_occ and free_tables:
                t_idx = free_tables.pop()
                dur = sample_duration(rng, is_weekend, hour)
                # Pastikan sesi tidak terpotong terlalu pendek dekat jam tutup
                start_min_offset = h_offset * 60 + int(rng.choice([0, 15, 30], p=[0.65, 0.20, 0.15]))
                if start_min_offset + dur > total_day_mins:
                    # Lewati mulai sesi baru jika sisa jam buka < durasi yang disampel (kecuali sisa >= 90m)
                    rem = total_day_mins - start_min_offset
                    if rem < 90:
                        continue
                    end_min_offset = total_day_mins
                    actual_dur = rem
                else:
                    end_min_offset = start_min_offset + dur
                    actual_dur = dur

                start_h_idx = start_min_offset // 60
                end_h_idx = min(hours_per_day, int(np.ceil(end_min_offset / 60)))
                for hh in range(start_h_idx, end_h_idx):
                    table_occupied_matrix[t_idx, hh] = 1

                # Simulasi keterlambatan >10 menit (puncak 19:00-21:00)
                is_late = bool(rng.random() < target_late_probability(hour, is_weekend))
                if is_late:
                    delay_min = int(rng.integers(11, 26))
                    hourly_late_cnt[h_offset] += 1
                    forfeited = bool(target_occ == 3 and rng.random() < 0.75)
                else:
                    delay_min = int(rng.integers(0, 11))
                    forfeited = False

                # Cek okupansi saat jam ini setelah ditambah
                now_full = int(table_occupied_matrix[:, h_offset].sum()) == TOTAL_TABLES
                was_queued = bool(now_full and hour >= 14 and rng.random() < 0.80)
                if was_queued:
                    if is_weekend and hour >= NIGHT_START_HOUR:
                        wait_min = int(rng.integers(30, 61))  # 30-60 menit weekend malam
                    else:
                        wait_min = int(rng.integers(15, 31))  # 15-30 menit normal
                    hourly_queue_cnt[h_offset] += 1
                    hourly_wait_sum[h_offset] += wait_min
                else:
                    wait_min = 0

                s_hh = OPEN_HOUR + start_min_offset // 60
                s_mm = start_min_offset % 60
                e_hh = (OPEN_HOUR + end_min_offset // 60)
                e_mm = end_min_offset % 60
                e_str = "24:00" if e_hh == 24 and e_mm == 0 else f"{e_hh:02d}:{e_mm:02d}"

                session_rows.append({
                    "session_id": f"SES-{session_counter:04d}",
                    "week_label": week_label,
                    "iso_week": iso_week,
                    "date": cur_date.isoformat(),
                    "day_name": day_name,
                    "is_weekend": is_weekend,
                    "table_id": f"Meja {t_idx + 1}",
                    "time_slot": "malam" if hour >= NIGHT_START_HOUR else "siang",
                    "start_hour": hour,
                    "start_time": f"{s_hh:02d}:{s_mm:02d}",
                    "end_time": e_str,
                    "duration_minutes": actual_dur,
                    "was_queued": was_queued,
                    "wait_minutes": wait_min,
                    "arrival_delay_minutes": delay_min,
                    "is_late_over_10min": is_late,
                    "forfeited_10min_rule": forfeited,
                    "data_source": "data_simulasi_terkalibrasi_owner",
                })
                session_counter += 1
                cur_occ += 1

        for h_offset, hour in enumerate(range(OPEN_HOUR, CLOSE_HOUR)):
            occ = int(table_occupied_matrix[:, h_offset].sum())
            all_full = bool(occ == TOTAL_TABLES)
            q_cnt = int(hourly_queue_cnt[h_offset])
            if all_full and q_cnt == 0:
                if is_weekend and hour >= NIGHT_START_HOUR:
                    w_val = float(rng.integers(30, 61))
                    q_cnt = int(rng.integers(1, 4))
                else:
                    w_val = float(rng.integers(15, 31))
                    q_cnt = int(rng.integers(1, 3))
            elif q_cnt > 0:
                w_val = round(float(hourly_wait_sum[h_offset] / q_cnt), 1)
            else:
                w_val = 0.0

            hourly_rows.append({
                "week_label": week_label,
                "iso_week": iso_week,
                "date": cur_date.isoformat(),
                "day_name": day_name,
                "is_weekend": is_weekend,
                "hour": hour,
                "hour_range": f"{hour:02d}:00-{hour+1:02d}:00",
                "time_slot": "malam" if hour >= NIGHT_START_HOUR else "siang",
                "occupied_tables": occ,
                "all_tables_full": all_full,
                "queue_count": q_cnt,
                "avg_wait_minutes": w_val,
                "late_count": int(hourly_late_cnt[h_offset]),
                "data_source": "data_simulasi_terkalibrasi_owner",
            })

    df_sessions = pd.DataFrame(session_rows)
    df_hourly = pd.DataFrame(hourly_rows)

    df_sessions.to_csv(out_dir / "billiard_usage_simulasi.csv", index=False)
    df_hourly.to_csv(out_dir / "hourly_occupancy_simulasi.csv", index=False)

    # Ringkasan mingguan untuk EX-3 (termasuk 1 minggu kosong untuk uji U19)
    weekly_metrics = {}
    for wk_label, g_ses in df_sessions.groupby("week_label", sort=True):
        g_hr = df_hourly[df_hourly["week_label"] == wk_label]
        day_counts = g_ses.groupby("day_name").size()
        hr_occ = g_hr.groupby("hour_range")["occupied_tables"].mean()
        top_table = g_ses["table_id"].value_counts().idxmax()
        weekly_metrics[wk_label] = {
            "period_label": wk_label,
            "total_sessions": int(len(g_ses)),
            "peak_day": str(day_counts.idxmax()),
            "peak_hour": str(hr_occ.idxmax()),
            "quiet_hour": str(hr_occ.idxmin()),
            "top_table": str(top_table),
            "avg_duration_minutes": round(float(g_ses["duration_minutes"].mean()), 1),
            "late_rate_percent": round(float(g_ses["is_late_over_10min"].mean() * 100), 1),
            "full_hours_percent": round(float(g_hr["all_tables_full"].mean() * 100), 1),
            "feedback_positive": int(rng.integers(5, 11)),
            "feedback_negative": int(rng.integers(2, 6)),
            "data_source": "data_simulasi_terkalibrasi_owner",
        }

    weekly_metrics["Minggu 5 (21 Des - 27 Des 2026 - Uji Kosong)"] = {
        "period_label": "Minggu 5 (21 Des - 27 Des 2026)",
        "total_sessions": 0,
        "peak_day": "-",
        "peak_hour": "-",
        "quiet_hour": "-",
        "top_table": "-",
        "avg_duration_minutes": 0,
        "late_rate_percent": 0,
        "full_hours_percent": 0,
        "feedback_positive": 0,
        "feedback_negative": 0,
        "data_source": "uji_minggu_kosong_u19",
    }

    with open(out_dir / "weekly_metrics_simulasi.json", "w", encoding="utf-8") as f:
        json.dump(weekly_metrics, f, indent=2, ensure_ascii=False)

    # Ringkasan operasional agregat (juga dibaca endpoint /owner/operational-stats)
    late_19_21 = df_sessions[df_sessions["start_hour"].between(19, 21)]["is_late_over_10min"].mean() * 100
    late_other = df_sessions[~df_sessions["start_hour"].between(19, 21)]["is_late_over_10min"].mean() * 100
    full_hours_df = df_hourly[df_hourly["all_tables_full"]]
    full_wknd_night = full_hours_df[(full_hours_df["is_weekend"]) & (full_hours_df["time_slot"] == "malam")]
    full_other = full_hours_df[~((full_hours_df["is_weekend"]) & (full_hours_df["time_slot"] == "malam"))]

    by_hour = (
        df_hourly.groupby(["hour_range", "time_slot"], as_index=False)
        .agg(
            avg_occupied_tables=("occupied_tables", "mean"),
            pct_all_full=("all_tables_full", lambda s: round(s.mean() * 100, 1)),
            avg_wait_when_full=("avg_wait_minutes", lambda s: round(s[s > 0].mean(), 1) if (s > 0).any() else 0.0),
            total_late_events=("late_count", "sum"),
        )
        .sort_values("hour_range")
    )
    by_hour["avg_occupied_tables"] = by_hour["avg_occupied_tables"].round(2)

    audit = {
        "data_source": "data_simulasi_terkalibrasi_owner",
        "assumption_open_hours": f"{OPEN_HOUR:02d}:00-{CLOSE_HOUR:02d}:00 ({hours_per_day} jam/hari)",
        "total_days": NUM_DAYS,
        "total_sessions": int(len(df_sessions)),
        "total_opening_hours": int(len(df_hourly)),
        "avg_duration_overall_min": round(float(df_sessions["duration_minutes"].mean()), 1),
        "avg_duration_siang_min": round(float(df_sessions[df_sessions["time_slot"] == "siang"]["duration_minutes"].mean()), 1),
        "avg_duration_malam_min": round(float(df_sessions[df_sessions["time_slot"] == "malam"]["duration_minutes"].mean()), 1),
        "avg_duration_weekday_min": round(float(df_sessions[~df_sessions["is_weekend"]]["duration_minutes"].mean()), 1),
        "avg_duration_weekend_min": round(float(df_sessions[df_sessions["is_weekend"]]["duration_minutes"].mean()), 1),
        "late_rate_overall_pct": round(float(df_sessions["is_late_over_10min"].mean() * 100), 1),
        "late_rate_19_21_pct": round(float(late_19_21), 1),
        "late_rate_other_hours_pct": round(float(late_other), 1),
        "all_3_tables_full_hours_pct": round(float(df_hourly["all_tables_full"].mean() * 100), 1),
        "avg_wait_full_normal_min": round(float(full_other["avg_wait_minutes"].mean()), 1) if len(full_other) else 0,
        "avg_wait_full_weekend_night_min": round(float(full_wknd_night["avg_wait_minutes"].mean()), 1) if len(full_wknd_night) else 0,
        "hourly_profile": by_hour.to_dict(orient="records"),
    }

    with open(out_dir / "operational_audit_simulasi.json", "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=2, ensure_ascii=False)

    print("=== AUDIT KALIBRASI DATA SIMULASI ===")
    for k, v in audit.items():
        if k != "hourly_profile":
            print(f"  {k}: {v}")
    return audit


if __name__ == "__main__":
    generate(Path("data"))
