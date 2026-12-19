"""Dasbor Streamlit Tera Cafe & Billiard (DS-5). Jalankan: streamlit run ds/dashboard.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import altair as alt, pandas as pd, streamlit as st
from ds import core, forecast

st.set_page_config(page_title="Dasbor Tera Cafe & Billiard", layout="wide")
st.title("🎱 Dasbor Owner — Tera Cafe & Billiard")

@st.cache_data
def default_data(): return core.load_default()
@st.cache_data
def clean_upload(raw: bytes):
    import io
    return core.clean(pd.read_csv(io.BytesIO(raw)))
@st.cache_data
def run_forecast(df): return forecast.run(df)

with st.sidebar:
    st.header("Data")
    up = st.file_uploader("Perbarui data (CSV)", type=["csv"], help="Kolom wajib: " + ", ".join(core.REQUIRED))
    df, log, label = default_data(), None, "SIMULASI (dummy) — bawaan"
    if up is not None:
        try:
            df, log = clean_upload(up.getvalue()); label = f"Berkas unggahan: {up.name}"
            st.success(f"Berkas diterima: {log['baris_akhir']} baris valid dari {log['baris_awal']}.")
        except Exception as e:
            st.error(f"Berkas ditolak: {e}. Dasbor tetap memakai data bawaan.")
    st.header("Filter")
    hari = st.multiselect("Hari", core.HARI, default=core.HARI)
    meja = st.multiselect("Meja", [1, 2, 3], default=[1, 2, 3])
    jam = st.slider("Rentang jam mulai", core.OPEN_H, core.CLOSE_H, (core.OPEN_H, core.CLOSE_H))
st.caption(f"Sumber data: **{label}**. Data dummy bukan kondisi operasional nyata.")

t1, t2, t3 = st.tabs(["Indikator bisnis", "Prediksi keramaian", "Kualitas data"])
with t1:
    f = core.apply_filters(df, hari, meja, jam[0], jam[1]); k = core.kpis(f)
    if k is None:
        st.warning("Tidak ada data untuk kombinasi filter ini.")
    else:
        c = st.columns(5)
        c[0].metric("Hari paling ramai", k["hari_ramai"]); c[1].metric("Jam paling ramai", k["jam_ramai"])
        c[2].metric("Jam paling sepi", k["jam_sepi"]); c[3].metric("Rata-rata durasi", f"{k['rata_durasi_menit']} mnt")
        c[4].metric("Giliran terlambat", f"{k['persen_terlambat']}%")
        st.write(f"Meja paling sering dipakai: **{k['meja_terbanyak']}** · Hari paling sepi: **{k['hari_sepi']}** · Total sesi: **{k['total_sesi']}**")
        a, b = st.columns(2)
        a.subheader("Rata-rata sesi per jam"); a.bar_chart(pd.Series(k["per_jam"]))
        b.subheader("Rata-rata sesi per hari"); b.bar_chart(pd.Series(k["per_hari"]).reindex(core.HARI))
        hm = f.groupby(["hari", "jam"]).size().reset_index(name="sesi")
        st.subheader("Peta keramaian (hari × jam)")
        st.altair_chart(alt.Chart(hm).mark_rect().encode(x=alt.X("jam:O", title="Jam"), y=alt.Y("hari:O", sort=core.HARI, title=None),
                        color=alt.Color("sesi:Q", scale=alt.Scale(scheme="oranges")), tooltip=["hari", "jam", "sesi"]), width="stretch")
        st.subheader("Pemakaian per meja"); st.bar_chart(pd.Series(k["per_meja"]))
with t2:
    try:
        fc = run_forecast(df)
        st.write(f"Model terpilih: **{fc['model_terpilih']}** (diuji pada {fc['hari_uji']} hari terakhir, pembagian berdasarkan waktu).")
        st.dataframe(pd.DataFrame(fc["perbandingan"]), hide_index=True)
        p = pd.DataFrame(fc["prediksi"]); p["slot"] = p.tanggal.str[5:] + " " + p.hari.str[:3]
        st.subheader("Prediksi sesi per jam — 7 hari ke depan")
        st.altair_chart(alt.Chart(p).mark_line().encode(x=alt.X("jam:O", title="Jam"), y=alt.Y("prediksi:Q", title="Sesi"), color="slot:N"), width="stretch")
        st.info("Slot sepi untuk promo: " + " · ".join(fc["slot_sepi"]))
        st.caption("Pengaruh fitur: " + str(fc["pengaruh_fitur"]) + " · Keterbatasan: " + " ".join(fc["keterbatasan"]))
    except core.DataError as e:
        st.warning(str(e))
with t3:
    st.write("Pembersihan data:", log or "data bawaan sudah dibersihkan (lihat docs/ds/wrangling_log.md)")
    st.dataframe(df.head(100), hide_index=True)
    st.download_button("Unduh data bersih (CSV)", df.to_csv(index=False), "usage_bersih.csv", "text/csv")
