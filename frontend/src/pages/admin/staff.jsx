import { useState, useEffect } from "react";

/* ============================================================
   PANEL STAF / OPERASIONAL TERA — satu file (struktur + CSS + JS)
   Alamat: /staff
   Tombol sudah berfungsi pada data contoh (mulai/akhiri sesi,
   panggil giliran, konfirmasi hadir, lewati, perbarui status).
   Login staf belum dibuat: tombol "Keluar" masih TODO.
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
`;

/* ============================================================
   DATA CONTOH (bukan data asli)
   Nanti ganti dengan data dari API Express, contoh:
   fetch("http://localhost:5000/api/meja").then(r => r.json())
   Jam skenario dibuat tetap 14.00 supaya contoh stabil.
   ============================================================ */
const NOW = 14 * 60; // menit sejak 00.00
const TOLERANSI = 10 * 60; // detik

const TABLES0 = [
  { id: 1, status: "used", start: 13 * 60, end: 15 * 60, rate: 30000 },
  { id: 2, status: "free", rate: 20000 },
  { id: 3, status: "used", start: 14 * 60, end: 14 * 60 + 90, rate: 20000 },
];

const QUEUE0 = [
  { kode: "A001", nama: "Pemain demo 01", meja: 2, durasi: 1, status: "Dipanggil", tipe: "antrean" },
  { kode: "A002", nama: "Pemain demo 02", meja: null, durasi: 1, status: "Menunggu", tipe: "antrean" },
  { kode: "A003", nama: "Pemain demo 03", meja: null, durasi: 1, status: "Menunggu", tipe: "antrean" },
  { kode: "B014", nama: "Booking demo", meja: 1, mulai: 15 * 60, selesai: 16 * 60, status: "Terjadwal", tipe: "booking" },
];

/* ---------------- HELPER ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const hm = (m) => `${pad(Math.floor(m / 60))}.${pad(m % 60)}`;
const rp = (n) => "Rp" + n.toLocaleString("id-ID");
const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
const shiftOf = (m) => (m < 18 * 60 ? "siang" : "malam");

/* ---------------- HALAMAN STAF ---------------- */
function Staff() {
  const [tables, setTables] = useState(TABLES0);
  const [queue, setQueue] = useState(QUEUE0);
  const [tab, setTab] = useState("semua");
  const [secs, setSecs] = useState(TOLERANSI);
  const [spinning, setSpinning] = useState(false);

  const called = queue.find((q) => q.status === "Dipanggil");
  const waiting = queue.find((q) => q.status === "Menunggu");
  const freeTable = tables.find((t) => t.status === "free");
  const calledKode = called ? called.kode : null;

  /* hitung mundur toleransi sejak giliran dipanggil */
  useEffect(() => {
    if (!calledKode) return undefined;
    setSecs(TOLERANSI);
    const id = setInterval(() => setSecs((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [calledKode]);

  /* ----- aksi ----- */
  const startSession = (q) => {
    const id = q.meja || (freeTable && freeTable.id);
    if (!id) return;
    setTables((ts) =>
      ts.map((t) => (t.id === id ? { ...t, status: "used", start: NOW, end: NOW + q.durasi * 60 } : t))
    );
    setQueue((qs) => qs.filter((x) => x.kode !== q.kode));
  };

  const endSession = (id) =>
    setTables((ts) => ts.map((t) => (t.id === id ? { id: t.id, status: "free", rate: t.rate } : t)));

  const callNext = () => {
    if (!waiting || called) return;
    const target = tables.find((t) => t.status === "free");
    if (!target) return;
    setQueue((qs) => qs.map((x) => (x.kode === waiting.kode ? { ...x, status: "Dipanggil", meja: target.id } : x)));
  };

  const skip = () => {
    if (!called) return;
    setQueue((qs) => {
      const rest = qs.filter((x) => x.kode !== called.kode);
      const idx = rest.map((x) => x.tipe).lastIndexOf("antrean");
      const moved = { ...called, status: "Menunggu", meja: null };
      rest.splice(idx + 1, 0, moved);
      return rest;
    });
  };

  const refresh = () => {
    setSpinning(true);
    setTimeout(() => setSpinning(false), 700);
  };

  /* ----- turunan tampilan ----- */
  const nAntrean = queue.filter((q) => q.tipe === "antrean").length;
  const nBooking = queue.filter((q) => q.tipe === "booking").length;
  const rows = queue.filter((q) => tab === "semua" || q.tipe === tab);
  const tglHari = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <style>{css}</style>

      {/* ===== NAV STAF ===== */}
      <header className="anav">
        <div className="container anav__in">
          <a href="/staff" className="logo">tera<small>Cafe & Billiard</small></a>
          <span className="anav__label">Operasional / Staf</span>
          <div className="anav__right">
            <a href="/" className="anav__site">Lihat website ↗</a>
            <button
              type="button"
              className="anav__out"
              onClick={() => {
                /* TODO: hapus token login staf, lalu arahkan ke halaman login */
                window.location.href = "/";
              }}
            >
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
                {tglHari} • {hm(NOW)} WIB<i>/</i>Skenario operasional • data contoh
              </p>
            </div>
            <button type="button" className="btn btn--dark" onClick={refresh}>
              Perbarui status <span className={spinning ? "spin" : ""} aria-hidden="true">↻</span>
            </button>
          </div>

          {/* ===== KARTU MEJA ===== */}
          <div className="tables">
            {tables.map((t) => {
              const used = t.status === "used";
              const forCalled = !used && called && called.meja === t.id;
              return (
                <article key={t.id} className="tcard">
                  <div className="tcard__head">
                    <h2>Meja {pad(t.id)}</h2>
                    <span className={`pill ${used ? "pill--used" : "pill--free"}`}>{used ? "Terpakai" : "Kosong"}</span>
                  </div>

                  {used ? (
                    <>
                      <h3>Sesi {hm(t.start)}–{hm(t.end)}</h3>
                      <div className="tcard__body">
                        <p>Sisa sesi: {Math.max(0, t.end - NOW)} menit</p>
                        <p>{rp(t.rate)} / jam • {shiftOf(NOW)}</p>
                      </div>
                      <button type="button" className="btn btn--soft btn--block" onClick={() => endSession(t.id)}>
                        Akhiri sesi &amp; kosongkan
                      </button>
                    </>
                  ) : (
                    <>
                      <h3>{forCalled ? `Siap konfirmasi ${called.kode}` : "Siap digunakan"}</h3>
                      <div className="tcard__body">
                        <p>{forCalled ? `Giliran dipanggil pukul ${hm(NOW)}` : "Belum ada giliran di meja ini"}</p>
                        <p>{rp(t.rate)} / jam • {shiftOf(NOW)}</p>
                      </div>
                      {forCalled ? (
                        <button type="button" className="btn btn--dark btn--block" onClick={() => startSession(called)}>
                          Mulai sesi {called.kode}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--soft btn--block"
                          disabled={!waiting || !!called}
                          onClick={callNext}
                          style={!waiting || called ? { opacity: 0.55 } : undefined}
                        >
                          {waiting && !called ? `Panggil ${waiting.kode}` : "Belum ada antrean"}
                        </button>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>

          {/* ===== ANTREAN + GILIRAN DIPANGGIL ===== */}
          <div className="row">
            <section className="card">
              <h2>Antrean &amp; booking</h2>
              <div className="tabs" role="tablist">
                {[
                  ["semua", `Semua (${queue.length})`],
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
                    <tr><th>Kode</th><th>Nama panggilan</th><th>Meja / durasi</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 ? (
                      <tr><td colSpan={4} className="empty">Belum ada data.</td></tr>
                    ) : (
                      rows.map((q) => (
                        <tr key={q.kode}>
                          <td>{q.kode}</td>
                          <td>{q.nama}</td>
                          <td>
                            {q.tipe === "booking"
                              ? `${pad(q.meja)} / ${hm(q.mulai)}–${hm(q.selesai)}`
                              : `${q.meja ? pad(q.meja) : "Bebas"} / ${q.durasi} jam`}
                          </td>
                          <td className={q.status === "Dipanggil" ? "st-called" : ""}>{q.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="card__note">Nama panggilan dan kode pada tampilan ini adalah data dummy.</p>
            </section>

            <aside className="call">
              <p className="call__label">Giliran dipanggil</p>
              {called ? (
                <>
                  <p className="call__code">{called.kode}</p>
                  <p className="call__who">Meja {pad(called.meja)} • {called.nama}</p>
                  <p className="call__meta">Dipanggil {hm(NOW)} • Batas hadir {hm(NOW + 10)}</p>
                  <p className={`call__timer ${secs === 0 ? "is-zero" : ""}`}>{mmss(secs)}</p>
                  <p className="call__hint">Toleransi sejak giliran dipanggil</p>
                  <button type="button" className="btn btn--dark btn--block" onClick={() => startSession(called)}>
                    Konfirmasi hadir &amp; mulai sesi
                  </button>
                  <button type="button" className="btn btn--off btn--block" disabled={secs > 0} onClick={skip}>
                    {secs > 0 ? "Lewati • setelah 10 menit" : "Lewati giliran"}
                  </button>
                </>
              ) : (
                <>
                  <p className="call__code">—</p>
                  <p className="call__none">
                    {waiting
                      ? "Belum ada giliran yang dipanggil."
                      : "Antrean kosong. Tidak ada giliran yang perlu dipanggil."}
                  </p>
                  <button
                    type="button"
                    className="btn btn--dark btn--block"
                    disabled={!waiting || !freeTable}
                    onClick={callNext}
                    style={!waiting || !freeTable ? { opacity: 0.5 } : undefined}
                  >
                    {waiting ? (freeTable ? `Panggil ${waiting.kode}` : "Semua meja terpakai") : "Panggil giliran berikutnya"}
                  </button>
                </>
              )}
            </aside>
          </div>

          <p className="stf__note">
            Perubahan status meja dilakukan staf. Booking berikutnya dan antrean perlu dicek sebelum memulai sesi.
          </p>

          <footer className="afoot">
            <span>© {new Date().getFullYear()} Tera Cafe &amp; Billiard • Magetan</span>
            <span>DEMO MVP • DATA CONTOH • BUKAN OPERASIONAL LANGSUNG</span>
          </footer>
        </div>
      </main>
    </>
  );
}

export default Staff;