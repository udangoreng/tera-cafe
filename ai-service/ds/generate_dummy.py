"""Membuat DATA DUMMY berlabel SIMULASI (rekap pemakaian meja + feedback) + sengaja menyisipkan data kotor."""
import numpy as np, pandas as pd
from .core import ROOT

def make(seed=42):
    rng = np.random.default_rng(seed)
    base = {10: .5, 11: .5, 12: .6, 13: .6, 14: 1.0, 15: 1.0, 16: 1.1, 17: 1.8, 18: 1.8, 19: 2.2, 20: 3.0, 21: 3.0, 22: 2.4, 23: 1.2}
    dow = {0: .9, 1: .8, 2: .8, 3: .95, 4: 1.3, 5: 1.6, 6: 1.5}
    rows, i = [], 0
    for d in pd.date_range("2026-10-10", "2026-12-18"):
        for h, b in base.items():
            lam = b * dow[d.dayofweek]
            for _ in range(rng.poisson(lam)):
                i += 1
                rows.append({"session_id": f"S{i:05d}", "tanggal": d.strftime("%Y-%m-%d"), "jam_mulai": f"{h:02d}:{rng.integers(0, 60):02d}",
                             "meja": int(rng.choice([1, 2, 3], p=[.45, .33, .22])), "durasi_menit": int(np.clip(rng.normal(70, 25), 15, 240)),
                             "jumlah_pemain": int(rng.integers(2, 7)), "terlambat": int(rng.random() < (0.12 if lam > 2.5 else 0.07)),
                             "sumber_data": "SIMULASI"})
    clean = pd.DataFrame(rows)
    raw = clean.copy().astype({"durasi_menit": float})
    ix = rng.permutation(len(raw))
    raw.loc[ix[:12], "durasi_menit"] = np.nan          # nilai kosong
    raw.loc[ix[12:18], "durasi_menit"] = -5            # tidak masuk akal
    raw.loc[ix[18:22], "durasi_menit"] = 900
    raw.loc[ix[22:27], "meja"] = 4                     # meja tidak ada
    raw.loc[ix[27:30], "terlambat"] = 2
    raw.loc[ix[30:33], "jam_mulai"] = "abc"            # format salah
    raw.loc[ix[40:80], "jam_mulai"] = raw.loc[ix[40:80], "jam_mulai"].str.replace(":", ".")  # format berbeda (bisa dibersihkan)
    raw = pd.concat([raw, raw.iloc[ix[100:125]]]).sample(frac=1, random_state=1).reset_index(drop=True)  # duplikat
    sent = pd.read_csv(ROOT.parent / "data/sentiment.csv").sample(150, random_state=7).reset_index(drop=True)
    dts = pd.date_range("2026-10-10", "2026-12-18")
    fb = pd.DataFrame({"tanggal": rng.choice(dts, 150), "teks": sent.text, "sentimen": sent.label, "sumber_data": "SIMULASI"})
    fb["tanggal"] = pd.to_datetime(fb.tanggal).dt.strftime("%Y-%m-%d")
    return raw, fb.sort_values("tanggal")
