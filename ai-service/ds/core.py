"""Inti Data Science: wrangling (assess+clean), KPI, filter. Dipakai dasbor Streamlit & FastAPI."""
from pathlib import Path
import numpy as np, pandas as pd

ROOT = Path(__file__).resolve().parent
HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
OPEN_H, CLOSE_H = 10, 23           # jam mulai sesi yang valid
REQUIRED = ["session_id", "tanggal", "jam_mulai", "meja", "durasi_menit", "jumlah_pemain", "terlambat"]
NUM = ["meja", "durasi_menit", "jumlah_pemain", "terlambat"]

class DataError(ValueError):
    pass

def assess(df: pd.DataFrame) -> dict:
    """Penilaian kualitas data mentah (tahap assessing)."""
    r = {"baris": len(df), "kolom_hilang": [c for c in REQUIRED if c not in df.columns]}
    if r["kolom_hilang"]:
        return r
    r["nilai_kosong_per_kolom"] = {c: int(df[c].isna().sum()) for c in REQUIRED if df[c].isna().any()}
    r["duplikat_session_id"] = int(df.duplicated("session_id").sum())
    d = df.drop_duplicates("session_id")
    r["meja_di_luar_1_3"] = int((~pd.to_numeric(d["meja"], errors="coerce").isin([1, 2, 3])).sum())
    dur = pd.to_numeric(d["durasi_menit"], errors="coerce")
    r["durasi_tak_masuk_akal"] = int(((dur <= 0) | (dur > 360)).sum())
    return r

def clean(df: pd.DataFrame):
    """Cleaning terdokumentasi. Mengembalikan (df_bersih, log)."""
    miss = [c for c in REQUIRED if c not in df.columns]
    if miss:
        raise DataError("Kolom wajib tidak ada: " + ", ".join(miss))
    log = {"baris_awal": len(df)}
    d = df[REQUIRED + (["sumber_data"] if "sumber_data" in df.columns else [])].copy()
    n = len(d); d = d.drop_duplicates("session_id"); log["duplikat_dibuang"] = n - len(d)
    d["tanggal"] = pd.to_datetime(d["tanggal"], errors="coerce")
    t = d["jam_mulai"].astype(str).str.strip().str.replace(".", ":", regex=False)
    d["jam_mulai"] = t
    d["jam"] = pd.to_datetime(t, format="%H:%M", errors="coerce").dt.hour
    for c in NUM:
        d[c] = pd.to_numeric(d[c], errors="coerce")
    bad = d[["tanggal", "jam"] + NUM].isna().any(axis=1)
    log["kosong_atau_format_salah_dibuang"] = int(bad.sum()); d = d[~bad]
    inv = ~(d.meja.isin([1, 2, 3]) & d.durasi_menit.between(5, 360) & d.jumlah_pemain.between(1, 12)
            & d.terlambat.isin([0, 1]) & d.jam.between(OPEN_H, CLOSE_H))
    log["tidak_masuk_akal_dibuang"] = int(inv.sum()); d = d[~inv]
    if d.empty:
        raise DataError("Tidak ada baris valid setelah pembersihan. Periksa isi berkas.")
    for c in ["jam"] + NUM:
        d[c] = d[c].astype(int)
    d["tanggal"] = d["tanggal"].dt.normalize()
    d["dow"] = d.tanggal.dt.dayofweek
    d["hari"] = d.dow.map(lambda i: HARI[i])
    d["periode"] = np.where(d.jam < 17, "siang", "malam")
    log["baris_akhir"] = len(d)
    return d.reset_index(drop=True), log

def load_default() -> pd.DataFrame:
    return clean(pd.read_csv(ROOT / "data/clean/usage_clean.csv"))[0]

def load_feedback() -> pd.DataFrame:
    return pd.read_csv(ROOT / "data/clean/feedback_dummy.csv", parse_dates=["tanggal"])

def apply_filters(df, hari=None, meja=None, jam_min=OPEN_H, jam_max=CLOSE_H):
    if hari: df = df[df.hari.isin(hari)]
    if meja: df = df[df.meja.isin(meja)]
    return df[df.jam.between(jam_min, jam_max)]

def _fmt(h): return f"{int(h):02d}.00"

def kpis(df):
    """Indikator bisnis. Rata-rata dihitung per hari agar adil antar hari/jam. None jika data kosong."""
    if df.empty:
        return None
    ndays = df.tanggal.nunique()
    per_hour = (df.groupby("jam").size().reindex(range(OPEN_H, CLOSE_H + 1), fill_value=0) / ndays).round(2)
    daily = df.groupby("tanggal").size()
    per_day = daily.groupby(daily.index.dayofweek).mean().reindex(range(7)).fillna(0).round(2)
    per_table = df.groupby("meja").size().reindex([1, 2, 3], fill_value=0)
    return {
        "total_sesi": int(len(df)), "jumlah_hari_data": int(ndays),
        "jam_ramai": _fmt(per_hour.idxmax()), "jam_sepi": _fmt(per_hour.idxmin()),
        "hari_ramai": HARI[int(per_day.idxmax())], "hari_sepi": HARI[int(per_day.idxmin())],
        "meja_terbanyak": f"Meja {int(per_table.idxmax())}",
        "rata_durasi_menit": round(float(df.durasi_menit.mean()), 1),
        "persen_terlambat": round(float(df.terlambat.mean() * 100), 1),
        "per_jam": {_fmt(h): float(v) for h, v in per_hour.items()},
        "per_hari": {HARI[i]: float(v) for i, v in per_day.items()},
        "per_meja": {f"Meja {m}": int(v) for m, v in per_table.items()},
    }

def weekly_metrics(df, fb=None):
    """Angka 7 hari terakhir dalam format siap pakai untuk POST /weekly-summary."""
    end = df.tanggal.max(); start = end - pd.Timedelta(days=6)
    w = df[df.tanggal >= start]
    k = kpis(w)
    m = {"total_booking": k["total_sesi"], "hari_ramai": k["hari_ramai"], "jam_ramai": k["jam_ramai"], "jam_sepi": k["jam_sepi"],
         "meja_terbanyak": k["meja_terbanyak"], "rata_durasi_menit": k["rata_durasi_menit"], "persen_terlambat": k["persen_terlambat"]}
    if fb is not None and len(fb):
        f = fb[(fb.tanggal >= start) & (fb.tanggal <= end)]
        m["sentimen_positif"] = int((f.sentimen == "positif").sum()); m["sentimen_negatif"] = int((f.sentimen == "negatif").sum())
    return {"week_label": f"{start:%d %b}-{end:%d %b %Y}", "metrics": m}
