import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { getTable, requestTable } from "../../services/api";

/* ============================================================
   HALAMAN MEJA (hasil scan QR di meja) — EX-1
   Alamat: /meja/:id   (contoh: /meja/2 untuk Meja 02)
   Customer memilih "Panggil staf" atau "Selesai main"; permintaan masuk
   ke halaman staf sesuai nomor meja (POST /tables/:id/requests).
   QR tidak valid menampilkan pesan, bukan layar error.
   ============================================================ */
const css = `
.qr { min-height: 100vh; background: #f4efe6; color: #17221f; font-family: "DM Sans", system-ui, sans-serif; display: grid; place-items: center; padding: 20px; }
.qr__card { width: min(440px, 100%); background: #fff; border: 1px solid #e6dcc8; border-top: 5px solid #ee7a42; border-radius: 22px; padding: 28px 24px; }
.qr__brand { font-weight: 700; color: #10302a; letter-spacing: .02em; margin-bottom: 14px; }
.qr h1 { font-size: 1.9rem; color: #10302a; margin: 0 0 6px; }
.qr__badge { display: inline-block; font-size: .76rem; font-weight: 700; padding: 5px 14px; border-radius: 99px; }
.qr__badge--kosong { background: #d8f0dc; color: #1c6b36; }
.qr__badge--terpakai, .qr__badge--antrean { background: #fde0d0; color: #b04a17; }
.qr p { color: #5d6a65; font-size: .92rem; line-height: 1.5; }
.qr__btns { display: grid; gap: 12px; margin-top: 22px; }
.qr__btn { min-height: 52px; border-radius: 99px; border: 1px solid #10302a; background: #10302a; color: #fff; font-weight: 700; font-size: .95rem; cursor: pointer; }
.qr__btn--ghost { background: #fff; color: #10302a; }
.qr__btn:disabled { opacity: .5; cursor: not-allowed; }
.qr__msg { margin-top: 18px; border-radius: 14px; padding: 12px 16px; font-size: .9rem; font-weight: 700; }
.qr__msg--ok { background: #d8f0dc; color: #1c6b36; }
.qr__msg--err { background: #fbe8e2; color: #963c34; }
.qr__link { display: inline-block; margin-top: 20px; color: #10302a; font-weight: 700; font-size: .88rem; }
`;

const STATUS_LABEL = { kosong: "Kosong", terpakai: "Terpakai", antrean: "Ditahan untuk antrean" };
const PESAN = {
  panggil_staf: "Permintaan terkirim. Staf akan segera ke mejamu.",
  selesai_main: "Terima kasih sudah main! Staf akan memeriksa meja dan memperbarui statusnya.",
};

export default function Meja() {
  const { id } = useParams();
  const [meja, setMeja] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [busy, setBusy] = useState("");
  const [hasil, setHasil] = useState(null); // { ok, text }

  const muat = useCallback(async () => {
    if (!/^\d+$/.test(String(id))) { setLoadErr("QR tidak valid atau meja tidak ditemukan. Hubungi staf ya."); return; }
    try { setMeja(await getTable(id)); setLoadErr(""); } catch (e) { setLoadErr(e.message); }
  }, [id]);
  useEffect(() => { muat(); }, [muat]);

  async function kirim(tipe) {
    if (busy) return;
    setBusy(tipe); setHasil(null);
    try {
      const r = await requestTable(id, tipe);
      setHasil({ ok: true, text: r.duplikat ? "Permintaanmu sudah masuk dan menunggu staf. Mohon ditunggu sebentar ya." : PESAN[tipe] });
      muat();
    } catch (e) {
      setHasil({ ok: false, text: e.message });
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="qr">
      <style>{css}</style>
      <main className="qr__card">
        <p className="qr__brand">tera · Cafe &amp; Billiard</p>
        {loadErr ? (
          <>
            <h1>Meja tidak ditemukan</h1>
            <p role="alert">{loadErr}</p>
          </>
        ) : !meja ? (
          <p>Memuat meja…</p>
        ) : (
          <>
            <h1>{meja.nama}</h1>
            <span className={`qr__badge qr__badge--${meja.status}`}>{STATUS_LABEL[meja.status] || meja.status}</span>
            <p style={{ marginTop: 12 }}>{meja.info}</p>
            <div className="qr__btns">
              <button type="button" className="qr__btn" disabled={!!busy} onClick={() => kirim("panggil_staf")}>
                {busy === "panggil_staf" ? "Mengirim…" : "Panggil staf"}
              </button>
              <button type="button" className="qr__btn qr__btn--ghost" disabled={!!busy || meja.status !== "terpakai"} onClick={() => kirim("selesai_main")}>
                {busy === "selesai_main" ? "Mengirim…" : "Selesai main"}
              </button>
            </div>
            {meja.status !== "terpakai" && <p style={{ marginTop: 10, fontSize: ".82rem" }}>“Selesai main” aktif saat meja sedang dipakai.</p>}
            {hasil && <p className={`qr__msg ${hasil.ok ? "qr__msg--ok" : "qr__msg--err"}`} role={hasil.ok ? "status" : "alert"}>{hasil.text}</p>}
          </>
        )}
        <Link to="/billiard" className="qr__link">← Cek meja &amp; booking</Link>
      </main>
    </div>
  );
}
