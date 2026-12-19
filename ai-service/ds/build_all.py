"""Jalankan semua pipeline DS: python -m ds.build_all
dummy -> assess -> clean -> analisis -> forecast -> verifikasi -> cek data teks (DS-7). Output ke docs/ds/."""
import csv, json
import pandas as pd
from pathlib import Path
from . import core, forecast
from .generate_dummy import make

R = core.ROOT; D = R.parent / "docs" / "ds"; D.mkdir(parents=True, exist_ok=True)

def wrangling():
    raw, fb = make()
    raw.to_csv(R / "data/raw/usage_dummy_raw.csv", index=False)
    a = core.assess(raw); d, log = core.clean(raw)
    d.drop(columns=["jam", "dow", "hari", "periode"]).sort_values(["tanggal", "jam_mulai"]).to_csv(R / "data/clean/usage_clean.csv", index=False)
    fb.to_csv(R / "data/clean/feedback_dummy.csv", index=False)
    (D / "wrangling_log.md").write_text(
        "# Data wrangling (DS-2) — DATA SIMULASI\n\n**Gathering:** data dibuat `ds/generate_dummy.py` (seed 42) karena rekap asli owner belum tersedia; "
        "10 Okt–18 Des 2026. Data kotor disisipkan sengaja agar tahap cleaning terdokumentasi.\n\n## Assessing\n```json\n" + json.dumps(a, indent=2) +
        "\n```\n## Cleaning\n```json\n" + json.dumps(log, indent=2) + "\n```\nAturan: buang duplikat `session_id`; format jam `19.30`→`19:30`; "
        "buang baris kosong/format salah; buang meja ∉ {1,2,3}, durasi ∉ [5,360] menit, pemain ∉ [1,12], terlambat ∉ {0,1}, jam ∉ [10,23].\n", encoding="utf-8")
    return d, fb, a, log

def analysis(d, fb):
    k = core.kpis(d); wk = d[d.dow >= 5]; wd = d[d.dow < 5]
    per_day = d.groupby("tanggal").size()
    avg_wk, avg_wd = per_day[per_day.index.dayofweek >= 5].mean(), per_day[per_day.index.dayofweek < 5].mean()
    malam = (d.periode == "malam").mean() * 100
    dur = d.groupby("periode").durasi_menit.mean().round(1).to_dict()
    late = d.groupby("periode").terlambat.mean().mul(100).round(1).to_dict()
    sp = sorted(k["per_jam"].items(), key=lambda x: x[1])[:3]; rm = sorted(k["per_jam"].items(), key=lambda x: -x[1])[:3]
    md = f"""# Analisis & rekomendasi (DS-3) — DATA SIMULASI
> Seluruh angka dari data dummy berlabel SIMULASI ({k['jumlah_hari_data']} hari, {k['total_sesi']} sesi). Bukan kondisi operasional nyata; ganti dengan rekap owner lalu jalankan ulang `python -m ds.build_all`.

**Proses:** data bersih (lihat `wrangling_log.md`) → agregasi jumlah sesi per hari/jam (dibagi jumlah hari agar adil) → ringkasan.

**1. Hari & jam paling ramai/sepi?** Hari ramai **{k['hari_ramai']}**, sepi **{k['hari_sepi']}**. Rata-rata sesi/hari: {k['per_hari']}.
Jam paling ramai: {', '.join(f'{h} ({v})' for h, v in rm)}; paling sepi: {', '.join(f'{h} ({v})' for h, v in sp)} (rata-rata sesi per jam per hari).
**2. Meja paling sering dipakai?** {k['meja_terbanyak']}. Jumlah sesi per meja: {k['per_meja']}.
**3. Rata-rata lama bermain?** {k['rata_durasi_menit']} menit (siang {dur.get('siang')}, malam {dur.get('malam')}).
**4. Persen giliran terlambat (>10 menit)?** {k['persen_terlambat']}% (siang {late.get('siang')}%, malam {late.get('malam')}%).
**5. Seberapa timpang keramaian?** {malam:.0f}% sesi terjadi malam (≥17.00); akhir pekan rata-rata {avg_wk:.1f} sesi/hari vs hari kerja {avg_wd:.1f}.

## Rekomendasi (didukung angka di atas)
- **Promo jam sepi** pada {', '.join(h for h, _ in sp)} (≈{sp[0][1]}–{sp[2][1]} sesi/jam) lewat Instagram/Threads → gunakan fitur draf caption (EX-4).
- **Siagakan staf** pada {', '.join(h for h, _ in rm)} dan hari {k['hari_ramai']}, saat antrean paling mungkin terbentuk.
- **Toleransi 10 menit** {'perlu dipantau karena terlambat cukup sering' if k['persen_terlambat'] > 10 else 'masih wajar'} ({k['persen_terlambat']}%); notifikasi giliran (EX-6) membantu menurunkannya.
- Pemakaian meja tidak merata ({k['per_meja']}): tawarkan meja yang kurang terpakai saat meja favorit penuh.
"""
    (D / "analisis.md").write_text(md, encoding="utf-8")

def forecast_report(d):
    f = forecast.run(d)
    rows = "\n".join(f"| {r['model']} | {r['mae']} | {r['rmse']} |" for r in f["perbandingan"])
    (D / "forecast_report.md").write_text(f"""# Model prediksi keramaian per jam (DS-8) — DATA SIMULASI
Target: jumlah sesi mulai per jam (jam 10–23). Fitur: jam, hari, akhir pekan, lag 7 & 14 hari (hanya data masa lalu).
**Pembagian data berdasarkan waktu:** latih sebelum {f['hari_uji']} hari terakhir, uji pada {f['hari_uji']} hari terakhir → tidak ada kebocoran.

| Model | MAE (sesi/jam) | RMSE |
|---|---|---|
{rows}

Model terpilih (MAE terendah dari model terlatih): **{f['model_terpilih']}**, lalu dilatih ulang pada seluruh data.
Pengaruh fitur (RandomForest): {f['pengaruh_fitur']}.
Slot sepi 7 hari ke depan: {f['slot_sepi']}.
Keterbatasan: {' '.join(f['keterbatasan'])}
""", encoding="utf-8")
    return f

def verify(d):
    """DS-4/U14: hitung ulang angka dasbor secara independen (csv murni) dan bandingkan."""
    rows = list(csv.DictReader(open(R / "data/clean/usage_clean.csv", encoding="utf-8")))
    n = len(rows); avg = sum(float(r["durasi_menit"]) for r in rows) / n; late = sum(int(r["terlambat"]) for r in rows) / n * 100
    cnt = {}
    for r in rows: cnt[int(r["jam_mulai"][:2])] = cnt.get(int(r["jam_mulai"][:2]), 0) + 1
    days = len({r["tanggal"] for r in rows}); busiest = f"{max(cnt, key=cnt.get):02d}.00"
    k = core.kpis(d)
    checks = [("total_sesi", n, k["total_sesi"]), ("rata_durasi_menit", round(avg, 1), k["rata_durasi_menit"]),
              ("persen_terlambat", round(late, 1), k["persen_terlambat"]), ("jam_ramai", busiest, k["jam_ramai"]), ("jumlah_hari", days, k["jumlah_hari_data"])]
    ok = all(a == b for _, a, b in checks)
    (D / "verifikasi.md").write_text("# Pemeriksaan ketepatan angka dasbor (U14)\n\n| Indikator | Hitung ulang (csv murni) | Dasbor | Cocok |\n|---|---|---|---|\n" +
        "\n".join(f"| {a} | {b} | {c} | {'✔' if b == c else '✘'} |" for a, b, c in checks) + f"\n\n**Hasil: {'LULUS' if ok else 'GAGAL'}**\n", encoding="utf-8")
    return ok

def text_check():
    """DS-7: kualitas dataset teks intent/sentimen + indikasi kebocoran train/test (split sama dengan training)."""
    from sklearn.model_selection import train_test_split
    from app.nlp import preprocess
    out = ["# Pemeriksaan dataset teks (DS-7)\n"]
    for name in ("intent", "sentiment"):
        df = pd.read_csv(R.parent / f"data/{name}.csv").drop_duplicates("text"); df["n"] = df.text.map(preprocess)
        conf = df.groupby("n").label.nunique(); tr, te = train_test_split(df, test_size=0.2, stratify=df.label, random_state=42)
        leak = int(te.n.isin(set(tr.n)).sum())
        out.append(f"## {name}\n- Distribusi: `{df.label.value_counts().to_dict()}`\n- Duplikat setelah normalisasi: {int(df.n.duplicated().sum())}\n"
                   f"- Teks sama berlabel beda (konflik): {int((conf > 1).sum())}\n- Split 80/20 stratified seed 42: teks uji identik dengan teks latih = **{leak}/{len(te)}**\n")
    out.append("Catatan: data dibuat dari template sehingga kalimat mirip lintas split; gunakan holdout tulisan tangan `data/eval/*.csv` untuk estimasi realistis. "
               "Format serah-terima: CSV UTF-8, kolom `text,label`; label intent ∈ {tanya_info, booking, feedback_keluhan, lainnya}; sentimen ∈ {positif, negatif}.\n")
    (D / "text_data_check.md").write_text("\n".join(out), encoding="utf-8")

if __name__ == "__main__":
    d, fb, a, log = wrangling(); analysis(d, fb); f = forecast_report(d); ok = verify(d); text_check()
    print("cleaning:", log); print("forecast:", f["model_terpilih"], f["perbandingan"]); print("verifikasi:", "LULUS" if ok else "GAGAL")
