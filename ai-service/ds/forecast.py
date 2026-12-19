"""DS-8: prediksi keramaian per jam (jumlah sesi mulai per jam). Split berdasarkan WAKTU (tanpa kebocoran)."""
import numpy as np, pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder
from .core import CLOSE_H, HARI, OPEN_H, DataError

FEATS = ["jam", "dow", "weekend", "lag7", "lag14"]
TEST_DAYS, HORIZON = 14, 7

def _grid(df):
    dates = pd.date_range(df.tanggal.min(), df.tanggal.max())
    idx = pd.MultiIndex.from_product([dates, range(OPEN_H, CLOSE_H + 1)], names=["tanggal", "jam"])
    return df.groupby(["tanggal", "jam"]).size().reindex(idx, fill_value=0).rename("y").reset_index()

def _features(s):
    s = s.sort_values(["jam", "tanggal"]).copy()
    s["lag7"] = s.groupby("jam").y.shift(7)      # jumlah sesi jam yang sama 7 hari lalu (hanya data MASA LALU)
    s["lag14"] = s.groupby("jam").y.shift(14)
    s["dow"] = s.tanggal.dt.dayofweek; s["weekend"] = (s.dow >= 5).astype(int)
    return s.sort_values(["tanggal", "jam"]).reset_index(drop=True)

def _models():
    oh = ColumnTransformer([("oh", OneHotEncoder(handle_unknown="ignore"), ["jam", "dow"])], remainder="passthrough")
    return {"Ridge": make_pipeline(oh, Ridge(alpha=1.0)),
            "RandomForest": RandomForestRegressor(n_estimators=200, min_samples_leaf=3, random_state=42)}

def run(df):
    if df.tanggal.nunique() < 28:
        raise DataError("Data kurang dari 4 minggu; model prediksi belum bisa dilatih.")
    s = _features(_grid(df)); ok = s.dropna(subset=["lag7", "lag14"])
    cut = s.tanggal.max() - pd.Timedelta(days=TEST_DAYS)
    tr, te = ok[ok.tanggal <= cut], ok[ok.tanggal > cut]
    rows = [{"model": "Baseline (sama dgn minggu lalu)", "mae": mean_absolute_error(te.y, te.lag7),
             "rmse": mean_squared_error(te.y, te.lag7) ** 0.5}]
    fitted, imp = {}, {}
    for name, m in _models().items():
        m.fit(tr[FEATS], tr.y); p = np.clip(m.predict(te[FEATS]), 0, None)
        rows.append({"model": name, "mae": mean_absolute_error(te.y, p), "rmse": mean_squared_error(te.y, p) ** 0.5})
        fitted[name] = m
    rf = fitted["RandomForest"]; imp = dict(zip(FEATS, map(float, rf.feature_importances_)))
    for r in rows: r["mae"], r["rmse"] = round(r["mae"], 3), round(r["rmse"], 3)
    best = min(rows[1:], key=lambda r: r["mae"])["model"]          # pilih dari model terlatih (bukan baseline)
    final = _models()[best].fit(ok[FEATS], ok.y)                   # latih ulang pada seluruh data
    ser = s.set_index(["tanggal", "jam"]).y; last = s.tanggal.max(); out = []
    for k in range(1, HORIZON + 1):
        d = last + pd.Timedelta(days=k)
        for h in range(OPEN_H, CLOSE_H + 1):
            out.append({"tanggal": d, "jam": h, "dow": d.dayofweek, "weekend": int(d.dayofweek >= 5),
                        "lag7": ser[(d - pd.Timedelta(days=7), h)], "lag14": ser[(d - pd.Timedelta(days=14), h)]})
    f = pd.DataFrame(out); f["prediksi"] = np.clip(final.predict(f[FEATS]), 0, None).round(2)
    f["hari"] = f.dow.map(lambda i: HARI[i]); f["tanggal"] = f.tanggal.dt.strftime("%Y-%m-%d")
    return {"model_terpilih": best, "perbandingan": rows, "pengaruh_fitur": {k: round(v, 3) for k, v in imp.items()},
            "hari_uji": TEST_DAYS, "prediksi": f[["tanggal", "hari", "jam", "prediksi"]].to_dict("records"),
            "slot_sepi": quiet_slots(f),
            "keterbatasan": ["Data simulasi, pola mengikuti asumsi pembuat data.", "Hanya ±10 minggu data; tanpa libur/event/cuaca.",
                             "Memprediksi jumlah sesi mulai per jam, bukan kapasitas meja."]}

def quiet_slots(f, n=3):
    """Jendela 2 jam paling sepi per hari, ambil n hari terendah -> teks siap untuk promo."""
    res = []
    for d, g in f.groupby("tanggal"):
        g = g.sort_values("jam").reset_index(drop=True); sums = g.prediksi.rolling(2).sum()
        i = int(sums.iloc[1:].idxmin()); res.append((float(sums[i]), g.hari[0], int(g.jam[i - 1])))
    return [f"{h} {s:02d}.00-{s + 2:02d}.00" for _, h, s in sorted(res)[:n]]
