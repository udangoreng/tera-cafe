import { useState, useEffect, useCallback } from "react";
import {
  auth,
  getStaffOverview,
  setTableStatus,
  seatQueue,
  skipQueue,
  handleRequest,
  completeBooking,
} from "../../services/api";

/* ============================================================
   PANEL STAF / OPERASIONAL TERA — satu file (struktur + CSS + JS)
   Alamat: /staff
   Terhubung ke back-end Express (JWT staf/owner):
   GET  /staff/overview            meja, antrean, booking, permintaan QR
   PATCH /staff/tables/:id         mulai / akhiri sesi
   POST /staff/queue/:id/seat|skip konfirmasi hadir / lewati giliran
   POST /staff/requests/:id/handle tandai permintaan QR selesai
   POST /staff/bookings/:id/complete
   Data diperbarui otomatis tiap 8 detik dan setelah setiap aksi.
   ============================================================ */

/* ---------------- CSS ---------------- */
const css = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=DM+Sans:wght@400;500;700&display=swap");

:root {
  --green: #10302a;
  --green-deep: #0a211d;
  --orange: #ee7a42;
  --orange-dark: #d9622b;
  --cream: #f4efe6;
  --mint: #e1eadd;
  --aqua: #3cc4df;
  --ink: #17221f;
  --muted: #5d6b66;
  --serif: "Cormorant Garamond", Georgia, serif;
  --sans: "DM Sans", system-ui, sans-serif;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body { font-family: var(--sans); color: var(--ink); background: var(--cream); line-height: 1.6; -webkit-font-smoothing: antialiased; }
a { color: inherit; text-decoration: none; }
ul { list-style: none; }
button { font: inherit; }
:focus-visible { outline: 3px solid var(--aqua); outline-offset: 3px; }
h1, h2, h3 { font-family: var(--sans); font-weight: 700; letter-spacing: -.02em; line-height: 1.1; }

.container { width: min(1160px, 100% - 40px); margin-inline: auto; }
.eyebrow { font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--green); margin-bottom: 14px; }
.muted { color: var(--muted); font-size: .88rem; }

@keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes spin { to { transform: rotate(360deg); } }

/* nav */
.anav { position: sticky; top: 0; z-index: 50; background: rgba(16,48,42,.97); backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255,255,255,.08); }
.anav__in { display: flex; align-items: center; gap: 28px; height: 76px; }
.logo { display: flex; flex-direction: column; line-height: 1; font-family: var(--serif); font-size: 2.1rem; font-weight: 600; color: var(--orange); letter-spacing: .01em; }
.logo small { font-family: var(--sans); font-size: .56rem; font-weight: 700; letter-spacing: .22em; text-transform: uppercase; color: #dfe9e3; margin-top: 6px; }
.anav__label { font-size: .78rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #fff; }
.anav__right { margin-left: auto; display: flex; align-items: center; gap: 22px; }
.anav__site { font-size: .88rem; color: #dfe9e3; }
.anav__site:hover { color: var(--orange); }
.anav__out { font-weight: 700; font-size: .88rem; color: #fff; background: rgba(255,255,255,.1); border: 0; border-radius: 10px; padding: 12px 26px; cursor: pointer; transition: background .2s; }
.anav__out:hover { background: var(--orange); }

/* konten */
.stf { padding: 44px 0 40px; }
.stf__top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
.stf h1 { font-size: clamp(2.2rem, 5vw, 3.2rem); color: var(--green); }
.stf__sub { color: var(--muted); margin-top: 14px; font-size: .95rem; }
.stf__sub i { font-style: normal; margin: 0 8px; }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 22px; border-radius: 8px; font-weight: 700; font-size: .86rem; border: 0; cursor: pointer; transition: transform .2s, background .2s, opacity .2s; text-align: left; }
.btn:hover:not(:disabled) { transform: translateY(-2px); }
.btn:disabled { cursor: not-allowed; }
.btn--dark { background: var(--green); color: #fff; }
.btn--dark:hover:not(:disabled) { background: var(--green-deep); }
.btn--soft { background: #f1ebdf; color: var(--green); }
.btn--soft:hover:not(:disabled) { background: #e8dfcd; }
.btn--off { background: #d5dccf; color: #5d6b66; }
.btn--block { width: 100%; justify-content: flex-start; padding: 14px 20px; }
.spin { animation: spin .7s linear; }

/* kartu meja */
.tables { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 30px; }
.tcard { background: #fff; border: 1px solid #e6dcc8; border-radius: 14px; padding: 24px; display: flex; flex-direction: column; animation: rise .5s both; }
.tcard:nth-child(2) { animation-delay: .07s; } .tcard:nth-child(3) { animation-delay: .14s; }
.tcard__head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.tcard h2 { font-size: 1.9rem; color: var(--green); }
.pill { font-size: .68rem; font-weight: 700; padding: 6px 16px; border-radius: 99px; }
.pill--used { background: #fbe4d3; color: #8d3d14; }
.pill--free { background: #e1eadd; color: #1c5a36; }
.tcard h3 { font-size: 1.1rem; color: var(--green); margin: 22px 0 12px; }
.tcard p { font-size: .88rem; color: var(--muted); }
.tcard p + p { margin-top: 6px; }
.tcard .btn { margin-top: auto; }
.tcard__body { margin-bottom: 22px; }

/* antrean */
.row { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-top: 28px; align-items: start; }
.card { background: #fff; border: 1px solid #e6dcc8; border-radius: 14px; padding: 28px; }
.card h2 { font-size: 1.9rem; color: var(--green); }
.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 22px; }
.tabs button { font-size: .8rem; font-weight: 700; padding: 7px 16px; border-radius: 99px; border: 1.5px solid #ddd2bb; background: transparent; color: var(--green); cursor: pointer; transition: all .2s; }
.tabs button:hover { border-color: var(--green); }
.tabs button.on { background: var(--green); border-color: var(--green); color: #fff; }
.tscroll { overflow-x: auto; }
.qt { width: 100%; border-collapse: collapse; min-width: 520px; font-size: .9rem; }
.qt th { background: #f4efe6; text-align: left; font-size: .7rem; font-weight: 700; color: var(--muted); padding: 11px 14px; }
.qt td { padding: 18px 14px; border-bottom: 1px solid #e6dcc8; color: var(--green); }
.qt td:first-child { font-weight: 700; }
.qt tr:last-child td { border-bottom: 1px solid #ddd2bb; }
.st-called { color: #b04a17; }
.empty { text-align: center; color: var(--muted); padding: 28px 0 !important; }
.card__note { font-size: .74rem; color: var(--muted); margin-top: 14px; }

/* giliran dipanggil */
.call { background: var(--mint); border: 1px solid #d3dccd; border-radius: 14px; padding: 28px; }
.call__label { font-size: .7rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--green); }
.call__code { font-size: clamp(2.6rem, 5vw, 3.6rem); font-weight: 700; letter-spacing: -.03em; color: var(--green); margin: 22px 0 18px; line-height: 1; }
.call__who { font-weight: 700; color: var(--green); }
.call__meta { font-size: .9rem; color: var(--muted); margin-top: 10px; }
.call__timer { font-size: clamp(2.2rem, 4vw, 2.9rem); font-weight: 700; letter-spacing: -.02em; color: var(--green); margin-top: 22px; font-variant-numeric: tabular-nums; line-height: 1.1; }
.call__timer.is-zero { color: #b04a17; }
.call__hint { font-size: .8rem; color: var(--muted); margin-bottom: 20px; }
.call .btn + .btn { margin-top: 10px; }
.call__none { color: var(--muted); font-size: .92rem; margin: 20px 0; }

.stf__note { font-size: .86rem; color: var(--muted); margin-top: 28px; }
.afoot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 30px; padding-top: 22px; border-top: 1px solid #ddd2bb; font-size: .76rem; color: var(--muted); }
.afoot span:last-child { font-weight: 700; letter-spacing: .04em; font-size: .68rem; }

/* ---------- RESPONSIVE ---------- */
@media (max-width: 1000px) {
  .tables { grid-template-columns: repeat(2, 1fr); }
  .row { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .anav__in { gap: 14px; height: 68px; }
  .anav__label { display: none; }
  .anav__right { gap: 14px; }
  .anav__out { padding: 10px 18px; }
  .stf { padding-top: 32px; }
  .card, .call { padding: 22px 18px; }
  .afoot { flex-direction: column; }
}
@media (max-width: 620px) {
  .tables { grid-template-columns: 1fr; }
  .stf__top .btn { width: 100%; }
}
@media (max-width: 520px) {
  .anav__site { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .tcard, .spin { animation: none; }
}

/* integrasi API */
.notice { margin-top: 18px; padding: 12px 16px; border-radius: 10px; font-size: .88rem; font-weight: 500; }
.notice--ok { background: var(--mint); color: var(--green); }
.notice--err { background: #fbe4d8; color: #8a3a12; }
.est { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; font-size: .78rem; color: var(--muted); }
.est select { font: inherit; padding: 6px 8px; border-radius: 8px; border: 1.5px solid #ddd2bb; background: #fff; color: var(--green); }
.mini { font: inherit; font-size: .74rem; font-weight: 700; padding: 6px 12px; border-radius: 99px; border: 1.5px solid var(--green); background: transparent; color: var(--green); cursor: pointer; }
.mini:disabled { opacity: .5; cursor: not-allowed; }
.reqs { margin-top: 24px; }
.reqs ul { list-style: none; margin-top: 14px; display: grid; gap: 10px; }
.reqs li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; background: #f4efe6; border-radius: 10px; color: var(--green); font-size: .9rem; }
.reqs li b { font-weight: 700; }
`;

/* ---------------- HELPER ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const hm = (m) => `${pad(Math.floor(m / 60))}.${pad(m % 60)}`;
const hmDate = (d) => `${pad(d.getHours())}.${pad(d.getMinutes())}`;
const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
const REFRESH_MS = 8000;

/* ---------------- HALAMAN STAF ---------------- */
function Staff() {
  const [data, setData] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("semua");
  const [spinning, setSpinning] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [estMenit, setEstMenit] = useState(60);

  const load = useCallback(async () => {
    try {
      setData(await getStaffOverview());
      setLoadErr("");
    } catch (e) {
      // 401 ditangani interceptor (kembali ke login); selain itu tampilkan pesan, data lama tetap terlihat
      setLoadErr(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(load, REFRESH_MS);
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [load]);

  /* jalankan aksi: tampilkan proses, hasil, dan muat ulang data */
  async function act(fn, okText) {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ type: "ok", text: okText });
      await load();
    } catch (e) {
      setNotice({ type: "err", text: e.message });
      await load();
    } finally {
      setBusy(false);
    }
  }

  const refresh = async () => {
    setSpinning(true);
    await load();
    setTimeout(() => setSpinning(false), 500);
  };

  /* ----- turunan data ----- */
  const tables = data ? data.meja : [];
  const antrean = data ? data.antrean : [];
  const bookings = data ? data.booking : [];
  const requests = data ? data.permintaan : [];
  const called = antrean.find((q) => q.status === "dipanggil") || null;
  const waiting = antrean.find((q) => q.status === "menunggu") || null;
  const shift = now.getHours() < 18 ? "siang" : "malam";

  const secs = called ? Math.max(0, Math.ceil((new Date(called.batasDatang).getTime() - now.getTime()) / 1000)) : 0;
  const batas = called ? new Date(called.batasDatang) : null;

  const rows = [
    ...antrean.map((q) => ({
      key: `q${q.id}`, id: q.id, kode: q.kode, nama: q.nama, tipe: "antrean",
      meja: q.mejaId || null, durasi: q.durasi,
      status: q.status === "dipanggil" ? "Dipanggil" : "Menunggu",
    })),
    ...bookings.map((b) => ({
      key: `b${b.id}`, id: b.id, kode: b.kode, nama: b.nama, tipe: "booking",
      meja: b.mejaId, mulai: b.mulai * 60, selesai: b.selesai * 60, status: "Terjadwal",
    })),
  ];
  const nAntrean = antrean.length;
  const nBooking = bookings.length;
  const shown = rows.filter((q) => tab === "semua" || q.tipe === tab);
  const tglHari = now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const anyFree = tables.some((t) => t.status === "kosong");

  return (
    <>
      <style>{css}</style>

      {/* ===== NAV STAF ===== */}
      <header className="anav">
        <div className="container anav__in">
          <a href="/staff" className="logo">tera<small>Cafe & Billiard</small></a>
          <span className="anav__label">Operasional / Staf</span>
          <div className="anav__right">
            {auth.getUser() && auth.getUser().role === "owner" && <a href="/dashboard" className="anav__site">Dasbor owner ↗</a>}
            <a href="/" className="anav__site">Lihat website ↗</a>
            <button type="button" className="anav__out" onClick={() => auth.logout()}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="stf">
        <div className="container">
          {/* ===== JUDUL ===== */}
          <div className="stf__top">
            <div>
              <p className="eyebrow">Operasional hari ini</p>
              <h1>Kelola meja &amp; giliran</h1>
              <p className="stf__sub">
                {tglHari} • {hmDate(now)} WIB<i>/</i>{data ? "Data langsung dari server" : "Memuat data…"}
              </p>
            </div>
            <button type="button" className="btn btn--dark" onClick={refresh}>
              Perbarui status <span className={spinning ? "spin" : ""} aria-hidden="true">↻</span>
            </button>
          </div>

          {loadErr && <p className="notice notice--err" role="alert">{loadErr} {data ? "Menampilkan data terakhir." : ""}</p>}
          {notice && <p className={`notice notice--${notice.type}`} role="status">{notice.text}</p>}

          {/* ===== KARTU MEJA ===== */}
          {!data && !loadErr && <p className="card__note">Memuat status meja…</p>}
          <div className="tables">
            {tables.map((t) => {
              const used = t.status === "terpakai";
              const held = t.status === "antrean";
              const forCalled = held && called && called.mejaId === t.id;
              const rate = shift === "siang" ? t.siang : t.malam;
              const finish = t.estimasiSelesai ? new Date(t.estimasiSelesai) : null;
              const sisa = finish ? Math.max(0, Math.round((finish.getTime() - now.getTime()) / 60000)) : null;
              return (
                <article key={t.id} className="tcard">
                  <div className="tcard__head">
                    <h2>Meja {pad(t.id)}</h2>
                    <span className={`pill ${used ? "pill--used" : held ? "pill--used" : "pill--free"}`}>
                      {used ? "Terpakai" : held ? "Ditahan" : "Kosong"}
                    </span>
                  </div>

                  {used ? (
                    <>
                      <h3>{finish ? `Selesai sekitar ${hmDate(finish)}` : "Sedang digunakan"}</h3>
                      <div className="tcard__body">
                        <p>{sisa !== null ? `Sisa sesi: ${sisa} menit` : "Estimasi selesai belum diisi"}</p>
                        <p>{rp(rate)} / jam • {shift}</p>
                      </div>
                      <button type="button" className="btn btn--soft btn--block" disabled={busy}
                        onClick={() => act(() => setTableStatus(t.id, "kosong"), `Meja ${pad(t.id)} dikosongkan.`)}>
                        Akhiri sesi &amp; kosongkan
                      </button>
                    </>
                  ) : held ? (
                    <>
                      <h3>{forCalled ? `Menunggu ${called.kode} hadir` : "Ditahan untuk antrean"}</h3>
                      <div className="tcard__body">
                        <p>{forCalled ? `Atas nama ${called.nama}` : "Meja sedang dipegang untuk antrean"}</p>
                        <p>{rp(rate)} / jam • {shift}</p>
                      </div>
                      {forCalled && (
                        <button type="button" className="btn btn--dark btn--block" disabled={busy}
                          onClick={() => act(() => seatQueue(called.id), `Sesi ${called.kode} dimulai di Meja ${pad(t.id)}.`)}>
                          Mulai sesi {called.kode}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <h3>Siap digunakan</h3>
                      <div className="tcard__body">
                        <p>Belum ada giliran di meja ini</p>
                        <p>{rp(rate)} / jam • {shift}</p>
                      </div>
                      <label className="est">
                        Estimasi lama main
                        <select value={estMenit} onChange={(e) => setEstMenit(Number(e.target.value))}>
                          {[30, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m} menit</option>)}
                        </select>
                      </label>
                      <button type="button" className="btn btn--soft btn--block" disabled={busy}
                        onClick={() => act(() => setTableStatus(t.id, "terpakai", estMenit), `Meja ${pad(t.id)} ditandai terpakai.`)}>
                        Mulai sesi (langsung main)
                      </button>
                    </>
                  )}
                </article>
              );
            })}
          </div>

          {/* ===== PERMINTAAN DARI QR MEJA ===== */}
          <section className="card reqs">
            <h2>Permintaan dari meja (QR)</h2>
            {requests.length === 0 ? (
              <p className="card__note">Belum ada permintaan baru.</p>
            ) : (
              <ul>
                {requests.map((r) => (
                  <li key={r.id}>
                    <span>
                      <b>{r.meja}</b> • {r.tipe === "panggil_staf" ? "Memanggil staf" : "Selesai main"} • {hmDate(new Date(r.dibuat))}
                    </span>
                    <button type="button" className="mini" disabled={busy}
                      onClick={() => act(() => handleRequest(r.id), "Permintaan ditandai selesai ditangani.")}>
                      Tandai ditangani
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ===== ANTREAN + GILIRAN DIPANGGIL ===== */}
          <div className="row">
            <section className="card">
              <h2>Antrean &amp; booking</h2>
              <div className="tabs" role="tablist">
                {[
                  ["semua", `Semua (${rows.length})`],
                  ["antrean", `Antrean (${nAntrean})`],
                  ["booking", `Booking (${nBooking})`],
                ].map(([v, l]) => (
                  <button key={v} type="button" role="tab" aria-selected={tab === v} className={tab === v ? "on" : ""} onClick={() => setTab(v)}>
                    {l}
                  </button>
                ))}
              </div>

              <div className="tscroll">
                <table className="qt">
                  <thead>
                    <tr><th>Kode</th><th>Nama panggilan</th><th>Meja / durasi</th><th>Status</th><th>Aksi</th></tr>
                  </thead>
                  <tbody>
                    {shown.length === 0 ? (
                      <tr><td colSpan={5} className="empty">Belum ada data.</td></tr>
                    ) : (
                      shown.map((q) => (
                        <tr key={q.key}>
                          <td>{q.kode}</td>
                          <td>{q.nama}</td>
                          <td>
                            {q.tipe === "booking"
                              ? `${pad(q.meja)} / ${hm(q.mulai)}–${hm(q.selesai)}`
                              : `${q.meja ? pad(q.meja) : "Bebas"} / ${q.durasi ? `${q.durasi} jam` : "-"}`}
                          </td>
                          <td className={q.status === "Dipanggil" ? "st-called" : ""}>{q.status}</td>
                          <td>
                            {q.tipe === "booking" ? (
                              <button type="button" className="mini" disabled={busy}
                                onClick={() => act(() => completeBooking(q.id), `Booking ${q.kode} ditandai selesai.`)}>
                                Selesai
                              </button>
                            ) : (
                              <button type="button" className="mini" disabled={busy}
                                onClick={() => act(() => skipQueue(q.id), `${q.kode} dilewati.`)}>
                                Lewati
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="card__note">Antrean dan booking tampil dari database. Nama panggilan tidak memuat data pribadi.</p>
            </section>

            <aside className="call">
              <p className="call__label">Giliran dipanggil</p>
              {called ? (
                <>
                  <p className="call__code">{called.kode}</p>
                  <p className="call__who">Meja {pad(called.mejaId)} • {called.nama}</p>
                  <p className="call__meta">Batas hadir {batas ? hmDate(batas) : "-"} WIB</p>
                  <p className={`call__timer ${secs === 0 ? "is-zero" : ""}`}>{mmss(secs)}</p>
                  <p className="call__hint">Toleransi 10 menit sejak giliran dipanggil</p>
                  <button type="button" className="btn btn--dark btn--block" disabled={busy}
                    onClick={() => act(() => seatQueue(called.id), `Sesi ${called.kode} dimulai.`)}>
                    Konfirmasi hadir &amp; mulai sesi
                  </button>
                  <button type="button" className="btn btn--off btn--block" disabled={busy || secs > 0}
                    onClick={() => act(() => skipQueue(called.id), `${called.kode} dilewati; antrean berikutnya dipanggil.`)}>
                    {secs > 0 ? "Lewati • setelah 10 menit" : "Lewati giliran"}
                  </button>
                </>
              ) : (
                <>
                  <p className="call__code">—</p>
                  <p className="call__none">
                    {waiting
                      ? anyFree ? "Antrean akan dipanggil otomatis saat meja kosong." : "Semua meja terpakai. Antrean dipanggil otomatis saat sesi diakhiri."
                      : "Antrean kosong. Tidak ada giliran yang perlu dipanggil."}
                  </p>
                </>
              )}
            </aside>
          </div>

          <p className="stf__note">
            Saat sesi diakhiri, antrean pertama otomatis dipanggil dan meja ditahan selama 10 menit. Jika tidak hadir, giliran berpindah ke antrean berikutnya.
          </p>

          <footer className="afoot">
            <span>© {new Date().getFullYear()} Tera Cafe &amp; Billiard • Magetan</span>
            <span>PROTOTIPE MVP</span>
          </footer>
        </div>
      </main>
    </>
  );
}

export default Staff;
