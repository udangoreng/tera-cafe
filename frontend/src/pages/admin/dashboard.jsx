import { useState, useEffect, useCallback, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import {
  auth, getStaffOverview, getAnalytics, getDsSummary, getForecast, getWeeklySummary,
  getStaffFeedback, createPromoDraft,
} from "../../services/api";
import { KartuSaran } from "./kritiksaran";

/* ============================================================
   DASHBOARD ADMIN TERA — satu file (kerangka + halaman Ringkasan)
   Alamat: /dashboard  (dilindungi RequireAuth di App.js)

   File ini berisi 2 bagian:
   1) KERANGKA ADMIN  (AdminLayout): sidebar, header, Keluar, footer,
      CSS bersama. Di-export supaya halaman Booking & Kelola menu
      bisa memakainya:  import { AdminLayout, Icon } from "./dashboard";
   2) HALAMAN RINGKASAN (Dashboard): isi halaman ini.

   Menu sidebar diatur di array NAV. Kalau halaman Booking / Kelola menu
   sudah ada, ubah  ready: false  menjadi  ready: true.
   Semua angka diambil dari back-end Express (/staff/overview, /owner/*).
   Bila database belum punya riwayat sesi, indikator memakai data simulasi
   dari layanan Data Science dan diberi label "Data simulasi".
   ============================================================ */

/* ############################################################
   BAGIAN 1 — KERANGKA ADMIN (dipakai semua halaman admin)
   ############################################################ */
/* ---------------- Menu sidebar ---------------- */
const NAV = [
  { to: "/dashboard", icon: "grid", label: "Ringkasan", ready: true, end: true, owner: true },
  { to: "/staff", icon: "table", label: "Operasional", ready: true },
  { to: "/dashboard/booking", icon: "calendar", label: "Booking", ready: true },
  { to: "/dashboard/menu", icon: "book", label: "Kelola menu", ready: true, owner: true },
  { to: "/dashboard/saran", icon: "list", label: "Kritik & Saran", ready: true },
];
const jamWib = () => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()).replace(":", ".");

/* ---------------- CSS bersama ---------------- */
export const layoutCss = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Sans:wght@400;500;700&display=swap");

:root {
  --green: #10302a;
  --green-deep: #0a211d;
  --green-soft: #2c5246;
  --orange: #ee7a42;
  --orange-dark: #d9622b;
  --cream: #f4efe6;
  --mint: #e1eadd;
  --aqua: #3cc4df;
  --ink: #17221f;
  --muted: #5d6b66;
  --line: #e6dcc8;
  --serif: "Cormorant Garamond", Georgia, serif;
  --sans: "DM Sans", system-ui, sans-serif;
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: var(--sans); color: var(--ink); background: var(--cream); line-height: 1.5; -webkit-font-smoothing: antialiased; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
ul { list-style: none; }
a { color: inherit; text-decoration: none; }
:focus-visible { outline: 3px solid var(--aqua); outline-offset: 2px; }

@keyframes rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes slidein { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }

/* ---------- Kerangka ---------- */
.adm { display: grid; grid-template-columns: 240px minmax(0, 1fr); min-height: 100vh; min-height: 100dvh; }

/* ---------- Sidebar ---------- */
.side { position: sticky; top: 0; height: 100vh; height: 100dvh; background: var(--green); color: #fff; display: flex; flex-direction: column; padding: 34px 14px 22px; z-index: 40; }
.brand { padding: 0 12px; display: flex; flex-direction: column; }
.brand b { font-family: var(--serif); font-weight: 500; font-size: 2.5rem; line-height: .9; color: var(--orange); letter-spacing: .01em; }
.brand small { font-size: .56rem; letter-spacing: .2em; text-transform: uppercase; color: #cfd9d3; margin-top: 8px; }
.side__label { font-size: .62rem; letter-spacing: .18em; text-transform: uppercase; color: #8fa49b; margin: 34px 0 12px 2px; }
.side__nav { display: grid; gap: 6px; }
.nav-btn { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; background: transparent; border: 0; border-radius: 12px; padding: 13px 16px; color: #dfe9e3; font-size: .95rem; transition: background .2s, color .2s; }
.nav-btn:hover { background: rgba(255,255,255,.07); }
.nav-btn[aria-current="page"] { background: var(--green-soft); color: #fff; font-weight: 500; }
.nav-btn[aria-disabled="true"] { opacity: .55; cursor: not-allowed; }
.nav-btn[aria-disabled="true"]:hover { background: transparent; }
.nav-btn svg { width: 20px; height: 20px; flex: none; }
.nav-btn { white-space: nowrap; }
.nav-btn[aria-disabled="true"] { gap: 12px; padding-right: 12px; }
.nav-soon { margin-left: auto; font-style: normal; font-size: .54rem; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; background: rgba(255,255,255,.12); padding: 3px 7px; border-radius: 99px; }
.side__out { margin-top: auto; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.12); }
.side__out .nav-btn { font-weight: 700; color: #fff; }
.side__out .nav-btn:hover { background: var(--orange); }
.scrim { display: none; }

/* ---------- Konten ---------- */
.main { padding: 26px 26px 22px; min-width: 0; display: flex; flex-direction: column; gap: 18px; }
.mbar { display: none; }

.top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
.eyebrow { font-size: .6rem; letter-spacing: .2em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
.top h1 { font-family: var(--serif); font-weight: 500; font-size: clamp(2.1rem, 4.2vw, 3rem); line-height: 1.08; color: var(--green); margin-top: 2px; letter-spacing: -.005em; }
.top__date { font-size: .82rem; color: var(--muted); margin-top: 2px; }
.top__tools { display: flex; align-items: center; gap: 14px; }

.search { display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid var(--line); border-radius: 99px; padding: 0 18px; height: 50px; width: 210px; transition: border-color .2s, box-shadow .2s; }
.search:focus-within { border-color: var(--green); box-shadow: 0 0 0 3px rgba(16,48,42,.08); }
.search svg { width: 17px; height: 17px; color: var(--muted); flex: none; }
.search input { border: 0; outline: 0; background: transparent; width: 100%; min-width: 0; font-size: .86rem; }
.search input::placeholder { color: #7b8782; }

.me { display: flex; align-items: center; gap: 12px; background: #fff; border: 1px solid var(--line); border-radius: 99px; padding: 5px 20px 5px 6px; }
.me__av { width: 38px; height: 38px; border-radius: 50%; background: var(--mint); color: var(--green); display: grid; place-items: center; }
.me__av svg { width: 18px; height: 18px; }
.me b { display: block; font-size: .84rem; line-height: 1.2; }
.me small { font-size: .72rem; color: var(--muted); }

.bell-wrap { position: relative; }
.bell { position: relative; width: 50px; height: 50px; border-radius: 50%; background: #fff; border: 1px solid var(--line); display: grid; place-items: center; color: var(--green); transition: border-color .2s; }
.bell:hover, .bell[aria-expanded="true"] { border-color: var(--green); }
.bell svg { width: 20px; height: 20px; }
.bell i { position: absolute; top: 12px; right: 13px; width: 9px; height: 9px; border-radius: 50%; background: var(--orange); border: 2px solid #fff; }
.pop { position: absolute; right: 0; top: 60px; width: min(320px, calc(100vw - 32px)); background: #fff; border: 1px solid var(--line); border-radius: 18px; box-shadow: 0 22px 50px rgba(16,48,42,.2); padding: 16px; z-index: 30; animation: slidein .2s ease; }
.pop h2 { font-size: .95rem; margin-bottom: 8px; }
.pop li { padding: 11px 0; border-top: 1px solid #efe8d8; font-size: .84rem; }
.pop li:first-of-type { border-top: 0; }
.pop li small { display: block; color: var(--muted); font-size: .74rem; }

/* ---------- Komponen bersama (dipakai semua halaman) ---------- */
.card { background: #fff; border: 1px solid var(--line); border-radius: 22px; padding: 24px 26px; min-width: 0; animation: rise .5s both; }
.card__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.card h2 { font-size: 1.32rem; font-weight: 700; letter-spacing: -.015em; color: var(--green); line-height: 1.25; }
.card__sub { font-size: .8rem; color: var(--muted); margin-top: 2px; }
.card__note { font-size: .76rem; color: var(--muted); margin-top: 6px; }
.tag { display: inline-block; background: #ece9dc; color: #34453f; font-size: .7rem; font-weight: 700; padding: 6px 14px; border-radius: 99px; white-space: nowrap; }
.ico-box { width: 40px; height: 40px; border-radius: 12px; background: #eaefe5; color: var(--green); display: grid; place-items: center; flex: none; }
.ico-box svg { width: 19px; height: 19px; }

.pill { display: inline-block; font-size: .7rem; font-weight: 700; padding: 5px 13px; border-radius: 99px; white-space: nowrap; }
.pill--terpakai, .pill--dipanggil { background: #fde0d0; color: #b04a17; }
.pill--kosong, .pill--terjadwal { background: #d8f0dc; color: #1c6b36; }
.pill--menunggu { background: #ece9dc; color: #4b5a54; }

.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; }
.tabs button { font-size: .78rem; font-weight: 700; padding: 7px 16px; border-radius: 99px; border: 1.5px solid #ddd2bb; background: transparent; color: var(--green); transition: all .2s; }
.tabs button:hover { border-color: var(--green); }
.tabs button.on { background: var(--green); border-color: var(--green); color: #fff; }

.tbl { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: .88rem; }
.tbl th { text-align: left; font-size: .76rem; font-weight: 700; color: #34453f; padding: 8px 12px 12px 0; }
.tbl td { padding: 14px 12px 14px 0; border-top: 1px solid #ebe5d6; }
.tbl td:first-child { font-weight: 700; color: var(--green); }
.tbl tr:last-child td { padding-bottom: 6px; }
.empty { text-align: center; color: var(--muted); font-size: .88rem; padding: 26px 0 10px; }

.foot { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: .74rem; color: var(--muted); margin-top: auto; padding-top: 4px; }
.foot b { font-size: .64rem; letter-spacing: .14em; text-transform: uppercase; color: #34453f; }

/* ================= RESPONSIVE ================= */
@media (max-width: 900px) {
  .adm { grid-template-columns: minmax(0, 1fr); }
  .side { position: fixed; top: 0; left: 0; bottom: 0; width: min(280px, 84vw); transform: translateX(-102%); visibility: hidden; transition: transform .28s cubic-bezier(.2,.8,.2,1), visibility 0s .28s; }
  .side.is-open { transform: none; visibility: visible; transition: transform .28s cubic-bezier(.2,.8,.2,1), visibility 0s; box-shadow: 20px 0 50px rgba(0,0,0,.25); }
  .scrim { display: block; position: fixed; inset: 0; background: rgba(10,33,29,.5); z-index: 35; animation: slidein .2s ease; }
  .mbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; position: sticky; top: 0; z-index: 30; margin: -26px -26px 0; padding: 12px 20px; background: var(--green); color: #fff; }
  .mbar .brand { padding: 0; }
  .mbar .brand b { font-size: 1.9rem; }
  .mbar .brand small { margin-top: 5px; }
  .burger { width: 46px; height: 46px; border-radius: 12px; border: 0; background: rgba(255,255,255,.1); display: grid; place-items: center; color: #fff; }
  .burger svg { width: 22px; height: 22px; }
  .top__tools { width: 100%; }
  .search { flex: 1; width: auto; }
}

@media (max-width: 760px) {
  .main { padding: 22px 16px 20px; gap: 16px; }
  .mbar { margin: -22px -16px 0; padding: 12px 16px; }
  .card { padding: 20px 18px; border-radius: 20px; }
  .me { padding: 5px; }
  .me > div:last-child { display: none; }

  .tbl thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .tbl, .tbl tbody { display: block; }
  .tbl tr { display: grid; grid-template-columns: 1fr auto; gap: 2px 12px; padding: 14px 0; border-top: 1px solid #ebe5d6; }
  .tbl tr:first-child { border-top: 0; }
  .tbl td { display: block; padding: 0; border: 0; font-size: .86rem; }
  .tbl td:nth-child(1) { grid-column: 1; grid-row: 1; font-size: .96rem; }
  .tbl td:nth-child(5) { grid-column: 2; grid-row: 1; justify-self: end; }
  .tbl td:nth-child(2) { grid-column: 1 / -1; grid-row: 2; }
  .tbl td:nth-child(3), .tbl td:nth-child(4) { grid-column: 1 / -1; color: var(--muted); font-size: .8rem; }
  .tbl td:nth-child(3)::before { content: "Meja: "; }
  .tbl td:nth-child(4)::before { content: "Durasi / jadwal: "; }
  .tbl tr:last-child td:last-child { padding-bottom: 0; }
}

@media (max-width: 420px) {
  .top h1 { font-size: 2rem; }
}

@media (prefers-reduced-motion: reduce) {
  .card, .pop, .scrim { animation: none; }
  .side, .nav-btn { transition: none; }
}
`;

/* ---------------- Ikon (juga dipakai halaman lain) ---------------- */
const ICONS = {
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10.5h16M9 3.5v4M15 3.5v4" /></>,
  book: <><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></>,
  out: <><path d="M9 4.5H6.5A2 2 0 0 0 4.5 6.5v11a2 2 0 0 0 2 2H9" /><path d="M14 8l4 4-4 4M18 12H9.5" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></>,
  user: <><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4" /></>,
  bell: <><path d="M6 17.5V11a6 6 0 1 1 12 0v6.5l1.5 1.5h-15L6 17.5z" /><path d="M10 21h4" /></>,
  table: <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.4" /></>,
  list: <><path d="M9 7h10M9 12h10M9 17h10" /><circle cx="5" cy="7" r=".9" /><circle cx="5" cy="12" r=".9" /><circle cx="5" cy="17" r=".9" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};
export function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/* ---------------- KERANGKA ---------------- */
export function AdminLayout({ judul, q = "", setQ, placeholder = "Cari kode atau meja", notif = [], children }) {
  const [drawer, setDrawer] = useState(false);
  const [open, setOpen] = useState(false);
  const bellRef = useRef(null);
  const { pathname } = useLocation();

  const tanggal = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const isOwner = (auth.getUser() || {}).role === "owner";
  const nav = NAV.filter((n) => !n.owner || isOwner);
  const [clock, setClock] = useState(jamWib);
  useEffect(() => {
    const id = setInterval(() => setClock(jamWib()), 30000);
    return () => clearInterval(id);
  }, []);

  function keluar() {
    auth.logout();
  }

  /* pindah halaman: tutup menu geser + notifikasi, kembali ke atas */
  useEffect(() => {
    setDrawer(false);
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  /* Esc menutup; klik di luar menutup notifikasi */
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") { setDrawer(false); setOpen(false); } };
    const onDown = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, []);

  /* kunci scroll halaman saat menu geser terbuka di HP */
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);

  return (
    <>
      <style>{layoutCss}</style>
      <div className="adm">
        {/* ===== SIDEBAR ===== */}
        <aside className={`side ${drawer ? "is-open" : ""}`} aria-label="Menu admin">
          <Link to={isOwner ? "/dashboard" : "/staff"} className="brand"><b>tera</b><small>Cafe &amp; Billiard</small></Link>
          <p className="side__label">Operasional</p>
          <nav className="side__nav">
            {nav.map((n) =>
              n.ready ? (
                <NavLink key={n.to} to={n.to} end={n.end} className="nav-btn">
                  <Icon name={n.icon} />{n.label}
                </NavLink>
              ) : (
                <span key={n.to} className="nav-btn" role="link" aria-disabled="true" title="Halaman ini segera hadir">
                  <Icon name={n.icon} />{n.label}<em className="nav-soon">Segera</em>
                </span>
              )
            )}
          </nav>
          <div className="side__out">
            <button type="button" className="nav-btn" onClick={keluar}><Icon name="out" />Keluar</button>
          </div>
        </aside>
        {drawer && <div className="scrim" onClick={() => setDrawer(false)} aria-hidden="true" />}

        {/* ===== KONTEN ===== */}
        <main className="main">
          <div className="mbar">
            <Link to={isOwner ? "/dashboard" : "/staff"} className="brand"><b>tera</b><small>Cafe &amp; Billiard</small></Link>
            <button type="button" className="burger" onClick={() => setDrawer(true)} aria-label="Buka menu" aria-expanded={drawer}>
              <Icon name="menu" />
            </button>
          </div>

          <header className="top">
            <div>
              <p className="eyebrow">Area admin</p>
              <h1>{judul}</h1>
              <p className="top__date">{tanggal} · {clock} WIB</p>
            </div>
            <div className="top__tools">
              {setQ && (
                <label className="search">
                  <Icon name="search" />
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
                </label>
              )}
              <div className="me">
                <span className="me__av"><Icon name="user" /></span>
                <div><b>Admin</b><small>Tim Tera</small></div>
              </div>
              <div className="bell-wrap" ref={bellRef}>
                <button type="button" className="bell" aria-label="Notifikasi" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                  <Icon name="bell" />{notif.length > 0 && <i />}
                </button>
                {open && (
                  <section className="pop" role="dialog" aria-label="Notifikasi">
                    <h2>Notifikasi</h2>
                    {notif.length === 0 ? (
                      <p className="card__sub">Belum ada notifikasi.</p>
                    ) : (
                      <ul>{notif.map((n, i) => <li key={i}>{n.judul}{n.sub && <small>{n.sub}</small>}</li>)}</ul>
                    )}
                  </section>
                )}
              </div>
            </div>
          </header>

          {children}

          <footer className="foot">
            <span>© {new Date().getFullYear()} Tera Cafe &amp; Billiard · Magetan</span>
            <b>Data contoh · Bukan operasional langsung</b>
          </footer>
        </main>
      </div>
    </>
  );
}

/* ############################################################
   BAGIAN 2 — HALAMAN RINGKASAN
   ############################################################ */
/* ---------------- CSS khusus Ringkasan ---------------- */
const css = `
/* ---------- KPI ---------- */
.kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.kpi { padding: 22px 24px; }
.kpi:nth-child(2) { animation-delay: .06s; } .kpi:nth-child(3) { animation-delay: .12s; }
.kpi__top { display: flex; align-items: center; gap: 14px; }
.kpi__top b { font-size: 1rem; color: var(--green); }
.kpi__row { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
.kpi__num { font-size: 2.5rem; font-weight: 700; letter-spacing: -.03em; color: var(--green); line-height: 1.05; font-variant-numeric: tabular-nums; }

/* ---------- Grafik + status ---------- */
.grid2 { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 18px; }
.chart { position: relative; margin-top: 8px; }
.chart svg { display: block; overflow: visible; }
.chart text { font-family: var(--sans); font-size: 11px; fill: var(--muted); }
.dot { cursor: pointer; transition: r .15s; }
.hit { fill: transparent; cursor: pointer; outline: none; }
.hit:focus-visible { stroke: var(--aqua); stroke-width: 3; }
.tip { position: absolute; background: var(--green); color: #fff; font-size: .74rem; font-weight: 700; padding: 6px 11px; border-radius: 9px; white-space: nowrap; pointer-events: none; transform: translate(-50%, -100%); box-shadow: 0 8px 18px rgba(16,48,42,.3); }
.tip--end { transform: translate(-100%, -100%); }

.tlist { display: grid; gap: 10px; margin-top: 16px; }
.trow { display: flex; align-items: center; gap: 12px; background: #f1efe4; border-radius: 14px; padding: 11px 14px 11px 11px; }
.trow .ico-box { background: #fff; width: 38px; height: 38px; border-radius: 10px; }
.trow div:nth-child(2) { flex: 1; min-width: 0; }
.trow b { display: block; font-size: .92rem; color: var(--green); line-height: 1.25; }
.trow small { display: block; font-size: .74rem; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.called { margin-top: 12px; background: #fbe4d3; border-radius: 14px; padding: 14px 16px; }
.called span { font-size: .6rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: #8d5030; }
.called b { display: block; font-size: 1.08rem; color: var(--green); margin-top: 3px; }
.called small { font-size: .76rem; color: #6f5a4c; }

@media (max-width: 1180px) {
  .grid2 { grid-template-columns: minmax(0, 1fr); }
  .tlist { grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }
  .called { grid-column: 1 / -1; }
}
@media (max-width: 760px) {
  .kpis { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .kpi { padding: 18px 20px; }
  .kpi__num { font-size: 2.2rem; }
  .tlist { grid-template-columns: minmax(0, 1fr); }
}
`;

/* ============================================================
   KONSTANTA & HELPER
   ============================================================ */
const BUKA = 10;
const TUTUP = 24;
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]; // indeks = weekday back-end (0 = Minggu)
const STATUS_LABEL = { terpakai: "Terpakai", kosong: "Kosong", antrean: "Ditahan", dipanggil: "Dipanggil", menunggu: "Menunggu", terjadwal: "Terjadwal" };
const pad = (n) => String(n).padStart(2, "0");
const jam = (h) => `${pad(Math.floor(h))}.${h % 1 ? "30" : "00"}`;
const namaMeja = (n) => `Meja ${pad(n)}`;
const wibHHMM = (iso) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso)).replace(":", ".");

/* ---------------- Grafik garis halus ---------------- */
/* Interpolasi monoton (tidak "melambung" melewati data) -> kurva Bezier */
function smooth(p) {
  const n = p.length;
  const dx = [], s = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = p[i + 1].x - p[i].x; s[i] = (p[i + 1].y - p[i].y) / dx[i]; }
  const t = [s[0]];
  for (let i = 1; i < n - 1; i++) t[i] = s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2;
  t[n - 1] = s[n - 2];
  for (let i = 0; i < n - 1; i++) {
    if (s[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / s[i], b = t[i + 1] / s[i], h = Math.hypot(a, b);
    if (h > 3) { t[i] = (3 * a / h) * s[i]; t[i + 1] = (3 * b / h) * s[i]; }
  }
  let d = `M ${p[0].x} ${p[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const k = dx[i] / 3;
    d += ` C ${p[i].x + k} ${p[i].y + t[i] * k}, ${p[i + 1].x - k} ${p[i + 1].y - t[i + 1] * k}, ${p[i + 1].x} ${p[i + 1].y}`;
  }
  return d;
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const set = () => setW(Math.max(240, Math.round(el.getBoundingClientRect().width)));
    set();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(set);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  return [ref, w];
}

function HourChart({ data }) {
  const [ref, w] = useWidth();
  const [hi, setHi] = useState(null);
  const H = 250, L = 42, R = 16, T = 16, B = 34;
  const pw = w - L - R, ph = H - T - B;
  const x0 = data[0][0], x1 = data[data.length - 1][0];
  const X = (h) => L + ((h - x0) / (x1 - x0)) * pw;
  const Y = (v) => T + (1 - v / 100) * ph;
  const pts = data.map(([h, v]) => ({ x: X(h), y: Y(v), h, v }));
  const line = smooth(pts);
  const area = `${line} L ${pts[pts.length - 1].x} ${T + ph} L ${pts[0].x} ${T + ph} Z`;
  const peak = data.reduce((b, d, i) => (d[1] > data[b][1] ? i : b), 0);
  const labelPts = w < 460 ? pts.filter((_, i) => i % 2 === 0) : pts;
  const act = hi !== null ? pts[hi] : null;

  return (
    <>
      <div className="chart" ref={ref}>
        <svg width={w} height={H} role="group" aria-label="Grafik pemakaian meja menurut jam">
          <defs>
            <linearGradient id="tAreaG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3d7a68" stopOpacity=".28" />
              <stop offset="100%" stopColor="#3d7a68" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#d9d3c0" strokeDasharray="3 5" />
              <text x={L - 10} y={Y(v) + 4} textAnchor="end">{v}%</text>
            </g>
          ))}
          <path d={area} fill="url(#tAreaG)" />
          <path d={line} fill="none" stroke="#10302a" strokeWidth="2.6" strokeLinecap="round" />
          {pts.map((p, i) => (
            <g key={p.h}>
              <circle className="dot" cx={p.x} cy={p.y} r={i === peak || i === hi ? 5.5 : 4} fill={i === peak ? "#10302a" : "#fff"} stroke="#10302a" strokeWidth="2" />
              <circle
                className="hit" cx={p.x} cy={p.y} r="16" tabIndex={0}
                aria-label={`Pukul ${jam(p.h)}, keterisian ${p.v} persen`}
                onMouseEnter={() => setHi(i)} onMouseLeave={() => setHi(null)}
                onFocus={() => setHi(i)} onBlur={() => setHi(null)}
                onClick={() => setHi(i === hi ? null : i)}
              />
            </g>
          ))}
          {labelPts.map((p) => (
            <text key={p.h} x={p.x} y={H - 10} textAnchor="middle">{jam(p.h)}</text>
          ))}
        </svg>
        {act && (
          <span className={`tip ${act.x > w - 70 ? "tip--end" : ""}`} style={{ left: act.x, top: act.y - 12 }}>
            {jam(act.h)} · {act.v}%
          </span>
        )}
      </div>
      <p className="card__note">Puncak pada pukul {jam(data[peak][0])} (jam paling ramai = 100%).</p>
    </>
  );
}

/* ---------------- Tabel antrean & booking ---------------- */
function QueueTable({ rows }) {
  if (!rows.length) return <p className="empty">Tidak ada data yang cocok.</p>;
  return (
    <table className="tbl">
      <thead>
        <tr><th>Kode</th><th>Nama panggilan</th><th>Meja</th><th>Durasi / jadwal</th><th>Status</th></tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.kode}>
            <td>{r.link ? <Link to={r.link} style={{ textDecoration: "underline" }}>{r.kode}</Link> : r.kode}</td>
            <td>{r.nama}</td>
            <td>{r.meja}</td>
            <td>{r.durasi}</td>
            <td><span className={`pill pill--${r.status}`}>{STATUS_LABEL[r.status]}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ---------------- CSS tambahan halaman Ringkasan ---------------- */
const extraCss = `
.insights { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-top: 16px; }
.ins { background: var(--cream); border-radius: 14px; padding: 14px 16px; }
.ins small { display: block; color: var(--muted); font-size: .76rem; margin-bottom: 4px; }
.ins b { color: var(--green); font-size: 1.05rem; }
.dflt { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.dsel { height: 40px; border: 1px solid var(--line); background: #fff; border-radius: 99px; padding: 0 14px; font-weight: 700; font-size: .82rem; color: var(--green); }
.dbtn { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 20px; border-radius: 99px; border: 1px solid var(--green-soft); background: var(--green-soft); color: #fff; font-weight: 700; font-size: .84rem; cursor: pointer; }
.dbtn:hover:not(:disabled) { background: var(--green); }
.dbtn:disabled { opacity: .55; cursor: not-allowed; }
.dbtn--ghost { background: #fff; color: var(--green); border-color: var(--line); }
.dnote { color: var(--muted); font-size: .84rem; margin-top: 10px; }
.derr { background: #fbe8e2; color: #963c34; border-radius: 12px; padding: 10px 14px; font-size: .86rem; margin-top: 12px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.chip { background: #d8f0dc; color: #1c6b36; border-radius: 99px; padding: 6px 14px; font-size: .8rem; font-weight: 700; }
.dtext { width: 100%; min-height: 130px; margin-top: 12px; border: 1px solid var(--line); border-radius: 14px; padding: 14px; font: inherit; font-size: .9rem; color: var(--ink); background: #fff; resize: vertical; }
.fbl { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 10px; }
.fbl li { border-top: 1px solid #e3dccb; padding-top: 10px; font-size: .88rem; }
.fbl small { display: block; color: var(--muted); margin-top: 2px; }
.pill--positif { background: #d8f0dc; color: #1c6b36; }
.pill--negatif { background: #fde0d0; color: #b04a17; }
.pill--belum { background: #ece9dc; color: #4b5a54; }
`;

const KPI_LABEL = { jamRamai: "Jam paling ramai", jamSepi: "Jam paling sepi", hariRamai: "Hari paling ramai", mejaTerbanyak: "Meja paling sering dipakai", durasi: "Rata-rata lama bermain", terlambat: "Giliran terlambat" };

/* Samakan bentuk indikator dari database (analytics) atau layanan DS (kpis simulasi) */
function indikator(an, ds) {
  if (an && an.totalSesi > 0) {
    const j = (h) => (h === null ? "–" : jam(h));
    return {
      sumber: "database",
      total: an.totalSesi,
      item: {
        jamRamai: j(an.jamRamai), jamSepi: j(an.jamSepi),
        hariRamai: an.hariRamai === null ? "–" : HARI[an.hariRamai],
        mejaTerbanyak: an.mejaTerpopuler ? namaMeja(an.mejaTerpopuler) : "–",
        durasi: an.rataRataDurasiMenit === null ? "–" : `${an.rataRataDurasiMenit} menit`,
        terlambat: an.persenGiliranTerlambat === null ? "–" : `${an.persenGiliranTerlambat}%`,
      },
      jamData: an.sesiPerJam.map((v, h) => [h, v]).filter(([h]) => h >= BUKA && h < TUTUP),
    };
  }
  const k = ds && ds.kpis;
  if (k) {
    return {
      sumber: "simulasi",
      total: k.total_sesi,
      item: {
        jamRamai: k.jam_ramai, jamSepi: k.jam_sepi, hariRamai: k.hari_ramai, mejaTerbanyak: k.meja_terbanyak,
        durasi: `${k.rata_durasi_menit} menit`, terlambat: `${k.persen_terlambat}%`,
      },
      jamData: Object.entries(k.per_jam).map(([h, v]) => [parseInt(h, 10), v]).filter(([h]) => h >= BUKA && h < TUTUP).sort((a, b) => a[0] - b[0]),
    };
  }
  return null;
}

/* Skala grafik 0–100% terhadap jam paling ramai */
function keRelatif(data) {
  const max = Math.max(...data.map((d) => d[1]));
  return max > 0 ? data.map(([h, v]) => [h, Math.round((v / max) * 100)]) : [];
}

/* ---------------- HALAMAN RINGKASAN ---------------- */
function Dashboard() {
  const [q, setQ] = useState("");
  const [fHari, setFHari] = useState("semua");
  const [fMeja, setFMeja] = useState("semua");

  const [ov, setOv] = useState(null);
  const [ovErr, setOvErr] = useState("");
  const [an, setAn] = useState(null);
  const [ds, setDs] = useState(null);
  const [anErr, setAnErr] = useState("");
  const [fc, setFc] = useState(null);
  const [fcErr, setFcErr] = useState("");
  const [ws, setWs] = useState(null);
  const [wsErr, setWsErr] = useState("");
  const [fbs, setFbs] = useState([]);
  const [promo, setPromo] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoErr, setPromoErr] = useState("");
  const [copied, setCopied] = useState(false);

  /* status meja, antrean, booking: diperbarui tiap 10 detik */
  const muatOverview = useCallback(async () => {
    try { setOv(await getStaffOverview()); setOvErr(""); } catch (e) { setOvErr(e.message); }
  }, []);
  useEffect(() => {
    muatOverview();
    const id = setInterval(muatOverview, 10000);
    return () => clearInterval(id);
  }, [muatOverview]);

  /* indikator + grafik: ikut filter hari & meja */
  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const params = {};
        if (fHari !== "semua") params.hari = Number(fHari);
        if (fMeja !== "semua") params.meja = Number(fMeja);
        const a = await getAnalytics(params);
        if (batal) return;
        setAn(a);
        setAnErr("");
        if (!a.totalSesi) {
          const dsParams = {};
          if (fHari !== "semua") dsParams.hari = HARI[Number(fHari)] === "Minggu" ? "Minggu" : HARI[Number(fHari)];
          if (fMeja !== "semua") dsParams.meja = Number(fMeja);
          try { const d = await getDsSummary(dsParams); if (!batal) setDs(d); } catch { if (!batal) setDs(null); }
        } else setDs(null);
      } catch (e) { if (!batal) setAnErr(e.message); }
    })();
    return () => { batal = true; };
  }, [fHari, fMeja]);

  /* prediksi, ringkasan mingguan, feedback: sekali saat halaman dibuka */
  useEffect(() => {
    getForecast().then((d) => { setFc(d); setFcErr(""); }).catch((e) => setFcErr(e.message));
    getWeeklySummary().then((d) => { setWs(d); setWsErr(""); }).catch((e) => setWsErr(e.message));
    getStaffFeedback().then((d) => setFbs(d.slice(0, 5))).catch(() => setFbs([]));
  }, []);

  async function buatPromo() {
    setPromoBusy(true); setPromoErr(""); setCopied(false);
    try { const r = await createPromoDraft(); setPromo(r.caption); } catch (e) { setPromoErr(e.message); } finally { setPromoBusy(false); }
  }
  async function salin() {
    try { await navigator.clipboard.writeText(promo); setCopied(true); } catch { setPromoErr("Salin otomatis tidak didukung browser ini. Blok teksnya lalu salin manual."); }
  }

  /* --- turunan dari overview --- */
  const meja = (ov && ov.meja) || [];
  const antreanAll = (ov && ov.antrean) || [];
  const dipanggil = antreanAll.filter((a) => a.status === "dipanggil");
  const menunggu = antreanAll.filter((a) => a.status === "menunggu");
  const booking = (ov && ov.booking) || [];
  const terpakai = meja.filter((m) => m.status !== "kosong").length;
  const giliran = dipanggil[0];
  const berikut = booking.find((b) => b.mulai >= Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" }).format(new Date()))) || booking[0];
  const namaById = Object.fromEntries(meja.map((m) => [m.id, m.nama]));

  const barisAntrean = antreanAll.map((a) => ({
    kode: a.kode, nama: a.nama,
    meja: a.status === "dipanggil" ? namaById[a.mejaId] || namaMeja(a.mejaId) : a.pref === "any" ? "Bebas" : namaById[a.pref] || namaMeja(a.pref),
    durasi: a.durasi ? `${a.durasi} jam` : "–",
    status: a.status,
  }));
  const barisBooking = booking.map((b) => ({ kode: b.kode, nama: b.nama, meja: b.meja, durasi: `${jam(b.mulai)}–${jam(b.selesai)}`, status: "terjadwal", link: `/dashboard/booking/${b.kode}` }));
  const query = q.trim().toLowerCase();
  const rows = [...barisAntrean, ...barisBooking].filter((r) => !query || [r.kode, r.nama, r.meja].some((x) => String(x).toLowerCase().includes(query)));

  const notif = [];
  if (giliran) notif.push({ judul: `${giliran.kode} dipanggil ke ${namaById[giliran.mejaId] || "meja"}`, sub: `Batas hadir pukul ${wibHHMM(giliran.batasDatang)} WIB` });
  if (berikut) notif.push({ judul: `Booking ${berikut.kode} pukul ${jam(berikut.mulai)}`, sub: `${berikut.meja} · ${berikut.nama}` });
  if (menunggu.length) notif.push({ judul: `${menunggu.length} pemain menunggu giliran` });

  const ind = indikator(an, ds);
  const dataJam = ind ? keRelatif(ind.jamData) : [];
  const sentimen = an && an.sentimen;

  return (
    <AdminLayout judul="Selamat datang, tim Tera." q={q} setQ={setQ} placeholder="Cari kode atau meja" notif={notif}>
      <style>{css}</style>
      <style>{extraCss}</style>

      {ovErr && <p className="derr" role="alert">Data operasional belum bisa dimuat: {ovErr}</p>}

      <section className="kpis" aria-label="Ringkasan hari ini">
        <article className="card kpi">
          <div className="kpi__top"><span className="ico-box"><Icon name="table" /></span><b>Meja terpakai</b></div>
          <div className="kpi__row">
            <p className="kpi__num">{ov ? `${terpakai} / ${meja.length}` : "…"}</p>
            <span className="tag">{ov ? `${meja.length - terpakai} meja tersedia` : "Memuat"}</span>
          </div>
        </article>
        <article className="card kpi">
          <div className="kpi__top"><span className="ico-box"><Icon name="list" /></span><b>Antrean aktif</b></div>
          <div className="kpi__row">
            <p className="kpi__num">{ov ? dipanggil.length + menunggu.length : "…"}</p>
            <span className="tag">{dipanggil.length} dipanggil · {menunggu.length} menunggu</span>
          </div>
        </article>
        <article className="card kpi">
          <div className="kpi__top"><span className="ico-box"><Icon name="calendar" /></span><b>Booking terjadwal</b></div>
          <div className="kpi__row">
            <p className="kpi__num">{ov ? booking.length : "…"}</p>
            <span className="tag">{berikut ? `Berikutnya pukul ${jam(berikut.mulai)}` : "Belum ada"}</span>
          </div>
        </article>
      </section>

      <div className="grid2">
        <section className="card">
          <div className="card__head">
            <div>
              <h2>Pemakaian menurut jam</h2>
              <p className="card__sub">Keramaian relatif per jam</p>
            </div>
            <div className="dflt">
              <select className="dsel" value={fHari} onChange={(e) => setFHari(e.target.value)} aria-label="Filter hari">
                <option value="semua">Semua hari</option>
                {HARI.map((h, i) => <option key={h} value={i}>{h}</option>)}
              </select>
              <select className="dsel" value={fMeja} onChange={(e) => setFMeja(e.target.value)} aria-label="Filter meja">
                <option value="semua">Semua meja</option>
                {(meja.length ? meja : [{ id: 1 }, { id: 2 }, { id: 3 }]).map((m) => <option key={m.id} value={m.id}>{namaMeja(m.id)}</option>)}
              </select>
              {ind && <span className="tag">{ind.sumber === "simulasi" ? "Data simulasi" : `${ind.total} sesi`}</span>}
            </div>
          </div>
          {anErr && <p className="derr" role="alert">Indikator belum bisa dimuat: {anErr}</p>}
          {dataJam.length > 1 ? (
            <HourChart data={dataJam} />
          ) : (
            <p className="empty">{an || anErr ? "Belum ada data pemakaian untuk filter ini." : "Memuat grafik…"}</p>
          )}
          {ind && (
            <div className="insights">
              {Object.keys(KPI_LABEL).map((k) => <div className="ins" key={k}><small>{KPI_LABEL[k]}</small><b>{ind.item[k]}</b></div>)}
            </div>
          )}
          {ind && ind.sumber === "simulasi" && <p className="dnote">Database belum punya riwayat sesi, jadi angka ini berasal dari data simulasi tim Data Science, bukan data operasional nyata.</p>}
        </section>

        <section className="card">
          <div className="card__head">
            <h2>Status meja</h2>
            <span className="tag">{wibHHMM(new Date().toISOString())} WIB</span>
          </div>
          <div className="tlist">
            {meja.map((m) => (
              <div className="trow" key={m.id}>
                <span className="ico-box"><Icon name="table" /></span>
                <div><b>{m.nama}</b><small>{m.info}</small></div>
                <span className={`pill pill--${m.status === "antrean" ? "dipanggil" : m.status}`}>{STATUS_LABEL[m.status]}</span>
              </div>
            ))}
            {!ov && !ovErr && <p className="empty">Memuat status meja…</p>}
            {giliran && (
              <div className="called">
                <span>Giliran dipanggil</span>
                <b>{giliran.kode} · {namaById[giliran.mejaId] || "meja"}</b>
                <small>Batas hadir pukul {wibHHMM(giliran.batasDatang)} WIB</small>
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <div className="card__head">
            <div><h2>Prediksi keramaian</h2><p className="card__sub">Model Data Science, 7 hari ke depan</p></div>
            <span className="tag">Data simulasi</span>
          </div>
          {fcErr && <p className="derr" role="alert">{fcErr}</p>}
          {!fc && !fcErr && <p className="empty">Memuat prediksi…</p>}
          {fc && (
            <>
              <p className="dnote">Model terpilih: <b>{fc.model_terpilih}</b>. Jam paling sepi yang diprediksi:</p>
              <div className="chips">{(fc.slot_sepi || []).map((s) => <span className="chip" key={s}>{s}</span>)}</div>
              {(fc.keterbatasan || []).length > 0 && <p className="dnote">Keterbatasan: {fc.keterbatasan[0]}</p>}
            </>
          )}
          <div className="dflt" style={{ marginTop: 18 }}>
            <button type="button" className="dbtn" onClick={buatPromo} disabled={promoBusy}>{promoBusy ? "Menyusun draf…" : "Buat draf caption promo"}</button>
            {promo && <button type="button" className="dbtn dbtn--ghost" onClick={salin}>{copied ? "Tersalin ✓" : "Salin"}</button>}
          </div>
          {promoErr && <p className="derr" role="alert">{promoErr}</p>}
          {promo && <textarea className="dtext" value={promo} onChange={(e) => { setPromo(e.target.value); setCopied(false); }} aria-label="Draf caption promo, bisa diubah" />}
        </section>

        <section className="card">
          <div className="card__head">
            <div><h2>Ringkasan mingguan</h2><p className="card__sub">Dari angka dasbor dan sentimen feedback</p></div>
            {ws && <span className="tag">{ws.mingguMulai}</span>}
          </div>
          {wsErr && <p className="derr" role="alert">{wsErr}</p>}
          {!ws && !wsErr && <p className="empty">Memuat ringkasan…</p>}
          {ws && <p className="dnote" style={{ color: "var(--ink)" }}>{ws.adaData ? ws.ringkasan : "Belum ada data untuk minggu ini."}</p>}

          <h2 style={{ marginTop: 22, fontSize: "1.05rem" }}>Kritik &amp; saran terbaru</h2>
          {sentimen && (
            <div className="chips">
              <span className="chip">{sentimen.positif} positif</span>
              <span className="chip" style={{ background: "#fde0d0", color: "#b04a17" }}>{sentimen.negatif} negatif</span>
              {sentimen.belumDianalisis > 0 && <span className="chip" style={{ background: "#ece9dc", color: "#4b5a54" }}>{sentimen.belumDianalisis} belum dianalisis</span>}
            </div>
          )}
          {fbs.length === 0 ? <p className="dnote">Belum ada kritik atau saran masuk.</p> : (
            <ul className="fbl">
              {fbs.map((f) => (
                <li key={f.id}>
                  {f.pesan}
                  <small>{f.topik} · <span className={`pill pill--${f.sentimen || "belum"}`}>{f.sentimen || "belum dianalisis"}</span></small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

        <section className="card">
        <div className="card__head">
          <h2>Antrean &amp; booking terbaru</h2>
          <span className="tag">{dipanggil.length + menunggu.length} antrean · {booking.length} booking</span>
        </div>
        <QueueTable rows={rows} />
      </section>
    </AdminLayout>
  );
}

export default Dashboard;

