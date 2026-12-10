import { useState } from "react";

/* ============================================================
   HALAMAN BILLIARD TERA — satu file (struktur + CSS + JS)
   Isi: cek meja & booking, plus daftar tunggu (tombol di bawah halaman).
   Alamat: /billiard   |   daftar tunggu langsung: /billiard#antrean
   Tidak butuh foto. Data meja masih contoh (lihat TODO untuk sambung ke Express).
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
body { font-family: var(--sans); color: var(--ink); background: var(--green); line-height: 1.6; -webkit-font-smoothing: antialiased; }
img { display: block; max-width: 100%; }
a { color: inherit; text-decoration: none; }
ul { list-style: none; }
:focus-visible { outline: 3px solid var(--aqua); outline-offset: 3px; }

.container { width: min(1160px, 100% - 40px); margin-inline: auto; }

h1, h2, h3 { font-family: var(--serif); font-weight: 500; line-height: 1.08; }
h1 { font-size: clamp(2.8rem, 7vw, 5.2rem); color: #fff; }
h1 em { color: var(--orange); font-weight: 500; }
h2 { font-size: clamp(2rem, 4.5vw, 3.2rem); }
h3 { font-size: 1.5rem; }

.eyebrow { font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--orange); font-weight: 700; margin-bottom: 14px; }
.eyebrow--dark { color: var(--orange-dark); }

/* ---------- Buttons & links ---------- */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 22px; border-radius: 10px; font-weight: 700; font-size: .92rem; border: 2px solid transparent; transition: transform .2s, background .2s, color .2s; cursor: pointer; }
.btn:hover { transform: translateY(-2px); }
.btn--orange { background: var(--orange); color: #fff; }
.btn--orange:hover { background: var(--orange-dark); }
.btn--ghost { border-color: rgba(255,255,255,.35); color: #fff; }
.btn--ghost:hover { background: rgba(255,255,255,.1); }
.btn--dark { background: var(--green); color: #fff; }
.btn--dark:hover { background: var(--green-deep); }
.btn--soft { background: #ece4d4; color: var(--green); }
.btn--block { width: 100%; }
.link { font-weight: 700; font-size: .92rem; color: var(--green); border-bottom: 2px solid var(--orange); padding-bottom: 2px; align-self: flex-end; }
.link--light { color: #fff; align-self: auto; display: inline-block; margin-top: 8px; }

/* ---------- Navbar ---------- */
.nav { position: sticky; top: 0; z-index: 50; background: rgba(16,48,42,.92); backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255,255,255,.08); }
.nav__inner { display: flex; align-items: center; justify-content: space-between; height: 72px; }
.logo { font-family: var(--serif); font-size: 2.1rem; font-weight: 600; color: var(--orange); line-height: .9; display: flex; flex-direction: column; }
.logo small { font-family: var(--sans); font-size: .5rem; letter-spacing: .2em; text-transform: uppercase; color: #cfd9d3; margin-top: 4px; }
.nav__links { display: flex; align-items: center; gap: 30px; color: #e9efe9; font-size: .92rem; }
.nav__links a:not(.btn):hover { color: var(--orange); }
.nav__burger { display: none; background: none; border: 0; width: 44px; height: 44px; cursor: pointer; flex-direction: column; justify-content: center; gap: 6px; align-items: center; }
.nav__burger span { width: 24px; height: 2px; background: #fff; border-radius: 2px; }

/* ---------- Footer ---------- */
.footer { background: var(--green); color: #cfd9d3; padding: 60px 0 24px; }
.footer__grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 40px; }
.footer__tag { font-family: var(--serif); font-style: italic; margin-top: 14px; }
.footer h4 { font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--orange); margin-bottom: 12px; }
.footer a { display: block; padding: 4px 0; font-size: .9rem; }
.footer a:hover { color: var(--orange); }
.footer__bottom { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,.1); font-size: .75rem; color: #8fa49b; gap: 10px; flex-wrap: wrap; }

/* ---------- BILLIARD PAGE ---------- */
.bpage { background: var(--cream); padding: 56px 0 70px; }
.bpage h1 { color: var(--green); font-size: clamp(2.2rem, 5.2vw, 4rem); }
.bpage h2 { color: var(--green); font-size: 1.8rem; }
.muted { color: var(--muted); font-size: .88rem; }
.bhead { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-bottom: 36px; flex-wrap: wrap; }
.bhead__sub { color: var(--muted); margin-top: 14px; max-width: 58ch; }
.bhead__stamp { font-size: .75rem; font-weight: 700; color: var(--green); background: var(--mint); padding: 6px 12px; border-radius: 99px; }

.badge { font-size: .72rem; font-weight: 700; padding: 5px 12px; border-radius: 99px; white-space: nowrap; }
.badge--kosong { background: #d8f0dc; color: #1c6b36; }
.badge--terpakai { background: #fde0d0; color: #b04a17; }

/* kartu meja */
.tgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.tcard { background: #fff; border: 1px solid #e6dcc8; border-radius: 16px; padding: 22px; display: flex; flex-direction: column; gap: 6px; transition: transform .25s, box-shadow .25s, border-color .25s; }
.tcard:hover { transform: translateY(-3px); box-shadow: 0 14px 28px rgba(16,48,42,.1); }
.tcard.is-chosen { border-color: var(--green); box-shadow: 0 0 0 2px var(--green); }
.tcard header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.tcard__price { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.tcard__price strong { font-size: 1.9rem; font-weight: 700; color: var(--green); letter-spacing: -.02em; }
.tcard__price span { font-size: .8rem; color: var(--muted); }
.tcard__night, .tcard__info { font-size: .85rem; color: var(--muted); }
.tcard__info { margin: 4px 0 12px; }
.btn:disabled { cursor: not-allowed; opacity: .75; }
.btn:disabled:hover { transform: none; }

/* panel */
.bgrid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; margin-top: 22px; align-items: start; }
.panel { background: #fff; border: 1px solid #e6dcc8; border-radius: 16px; padding: 28px; }
.panel--mint { background: var(--mint); border-color: transparent; }
.steps { display: flex; gap: 14px; flex-wrap: wrap; margin: 10px 0 24px; font-size: .75rem; color: #9aa59f; }
.steps li.on { color: var(--green); font-weight: 700; }
.steps li + li::before { content: "/"; margin-right: 14px; color: #c9c2b0; font-weight: 400; }

.fgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 18px; }
.field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 0; }
.fgrid + .hint, .field + .fgrid { margin-top: 16px; }
.field span { font-size: .8rem; font-weight: 700; color: var(--green); }
.field input, .field select { width: 100%; font: inherit; font-size: .95rem; color: var(--ink); background: var(--cream); border: 1.5px solid #e6dcc8; border-radius: 8px; padding: 13px 14px; transition: border-color .2s; }
.field select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 34px; }
.field input:focus, .field select:focus { outline: none; border-color: var(--green); }
.hint { font-size: .78rem; color: var(--muted); margin: 14px 0 18px; }
.error { background: #fde0d0; color: #9a3d10; padding: 10px 14px; border-radius: 8px; font-size: .85rem; margin-bottom: 14px; }
form .btn { margin-top: 6px; }
form .hint:last-child { margin: 12px 0 0; }

.sum__top { margin: 14px 0 6px; color: var(--green); }
.sum__date { color: var(--muted); }
.panel--mint hr { border: 0; border-top: 1px solid #c7d3c2; margin: 18px 0; }
.sum__label { color: var(--muted); font-size: .9rem; }
.sum__total { font-size: 2.4rem; font-weight: 700; color: var(--green); letter-spacing: -.02em; line-height: 1.2; margin: 4px 0 10px; }
.sum__pay { font-weight: 500; margin-bottom: 14px; }

.done { text-align: left; display: grid; gap: 12px; }
.done__code { font-size: clamp(2.6rem, 8vw, 4rem); font-weight: 700; color: var(--green); letter-spacing: -.02em; line-height: 1; }
.done .btn { justify-self: start; }
.full-note { margin-top: 22px; }

.stampbar { margin-top: 22px; background: var(--green); color: #fff; border-radius: 12px; padding: 20px 26px; }
.stampbar .eyebrow { margin-bottom: 6px; }
.textlink { display: inline-block; margin-top: 18px; background: none; border: 0; border-bottom: 1px solid #d9ceb8; padding: 0 0 14px; width: 100%; text-align: left; font: inherit; font-size: .95rem; color: var(--ink); cursor: pointer; }
.textlink:hover { color: var(--orange-dark); }

/* daftar tunggu */
.alert { background: #fbe4d3; border-radius: 12px; padding: 20px 26px; display: flex; justify-content: space-between; gap: 16px; align-items: center; flex-wrap: wrap; color: #8d3d14; }
.alert h3 { font-family: var(--sans); font-size: 1.1rem; font-weight: 700; margin-bottom: 4px; }
.alert p { font-size: .85rem; }
.alert > span { font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.wgrid { display: grid; grid-template-columns: 1fr 1.1fr; gap: 24px; margin-top: 22px; align-items: stretch; }
.wgrid .panel .field { margin-top: 16px; }
.wgrid .panel .fgrid { margin-bottom: 8px; }
.wgrid .panel h2 { margin-bottom: 4px; }
.ticket { background: var(--green); color: #fff; border-radius: 16px; padding: 30px; display: flex; flex-direction: column; gap: 10px; }
.ticket__code { font-size: clamp(3.4rem, 9vw, 5.4rem); font-weight: 700; letter-spacing: -.03em; line-height: 1; margin: 14px 0 10px; color: var(--cream); }
.ticket h3 { font-family: var(--sans); font-size: 1.4rem; font-weight: 700; }
.ticket p { color: #cfdad4; font-size: .92rem; }
.ticket .ticket__name { color: var(--orange); font-weight: 700; }
.ticket__foot { margin-top: auto; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.18); display: flex; flex-direction: column; gap: 12px; }
.ticket__refresh { align-self: flex-end; background: none; border: 0; color: var(--orange); font: inherit; font-weight: 700; font-size: .9rem; cursor: pointer; }
.ticket__refresh:disabled { opacity: .45; cursor: not-allowed; }
.ticket__refresh i { display: inline-block; font-style: normal; }
.ticket__refresh i.spin { animation: rot .7s linear infinite; }
@keyframes rot { to { transform: rotate(360deg); } }

.tolerance { margin-top: 22px; background: var(--mint); border-radius: 14px; padding: 26px 30px; display: grid; grid-template-columns: 200px 1fr; gap: 24px; align-items: center; }
.tolerance__big { font-family: var(--serif); font-size: 2.6rem; color: var(--green); line-height: 1; }
.tolerance h3 { font-family: var(--sans); font-size: 1.1rem; font-weight: 700; color: var(--green); margin-bottom: 6px; }
.tolerance p { color: var(--muted); font-size: .88rem; max-width: 70ch; }

.nav__links a.is-active:not(.btn) { color: var(--orange); }

@media (max-width: 960px) {
  .bgrid, .wgrid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .nav__burger { display: flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta { margin-top: 14px; }
  .bpage { padding: 36px 0 50px; }
  .tgrid { grid-template-columns: 1fr; }
  .panel { padding: 22px 18px; }
  .tolerance { grid-template-columns: 1fr; gap: 10px; padding: 22px 20px; }
  .ticket { padding: 24px 20px; }
  .footer__grid { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .fgrid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .tcard, .ticket__refresh i.spin { transition: none; animation: none; }
}

`;

/* ---------------- NAVBAR ---------------- */
const LINKS = [
  { to: "/", label: "Beranda" },
  { to: "/billiard", label: "Billiard" },
  { to: "/menu", label: "Menu" },
  { to: "/bantuan", label: "Bantuan & visi" },
];

function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav">
      <div className="container nav__inner">
        <a href="/" className="logo" onClick={() => setOpen(false)}>
          tera
          <small>Cafe & Billiard</small>
        </a>

        <nav className={`nav__links ${open ? "is-open" : ""}`}>
          {LINKS.map((l) => (
            <a key={l.to} href={l.to} className={window.location.pathname === l.to ? "is-active" : undefined} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a href="/billiard" className="btn btn--orange nav__cta" onClick={() => setOpen(false)}>
            Cek meja
          </a>
        </nav>

        <button
          className="nav__burger"
          aria-label="Buka menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}

/* ---------------- FOOTER ---------------- */
function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <div className="logo">tera<small>Cafe & Billiard</small></div>
          <p className="footer__tag">Where coffee meets society.</p>
        </div>
        <div>
          <h4>Jelajahi</h4>
          <a href="/billiard">Billiard & booking</a>
          <a href="/menu">Menu</a>
          <a href="/bantuan">Bantuan & visi</a>
        </div>
        <div>
          <h4>Terhubung</h4>
          <a href="https://instagram.com/tera.cafebilliard" target="_blank" rel="noreferrer">Instagram @tera.cafebilliard</a>
          <a href="https://wa.me/6282236619600" target="_blank" rel="noreferrer">WhatsApp 0822-361-9600</a>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} Tera Cafe & Billiard</span>
        <span>Made with coffee, in Magetan</span>
      </div>
    </footer>
  );
}

/* ---------------- DATA CONTOH ---------------- */
/* Nanti ganti dengan data dari API Express (lihat komentar TODO di bawah). */
const TABLES = [
  { id: 1, nama: "Meja 01", status: "terpakai", siang: 30000, malam: 35000, info: "Sesi contoh selesai 15.00" },
  { id: 2, nama: "Meja 02", status: "kosong", siang: 20000, malam: 25000, info: "Siap untuk booking" },
  { id: 3, nama: "Meja 03", status: "terpakai", siang: 20000, malam: 25000, info: "Sesi contoh selesai 15.30" },
];
const STATUS_LABEL = { kosong: "Kosong", terpakai: "Terpakai" };
const JAM_BUKA = 10;
const JAM_TUTUP = 24;
const MULAI_MALAM = 18; // mulai jam ini = tarif malam

const rp = (n) => "Rp" + n.toLocaleString("id-ID");
const pad = (n) => String(n).padStart(2, "0");
const jam = (h) => `${pad(h)}.00`;
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const tgl = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const kode = (prefix) => prefix + Math.floor(1000 + Math.random() * 9000);

const JAM_OPTIONS = Array.from({ length: JAM_TUTUP - JAM_BUKA }, (_, i) => JAM_BUKA + i);
const DURASI_OPTIONS = [1, 2, 3, 4];

/* ---------------- HALAMAN BILLIARD ---------------- */
function Billiard() {
  const [view, setView] = useState(() => (window.location.hash === "#antrean" ? "waiting" : "booking"));

  /* --- booking --- */
  const firstFree = TABLES.find((t) => t.status === "kosong");
  const [selectedId, setSelectedId] = useState(firstFree ? firstFree.id : null);
  const [form, setForm] = useState({ nama: "", tanggal: todayISO(), mulai: 14, durasi: 1 });
  const [error, setError] = useState("");
  const [booked, setBooked] = useState(null);

  /* --- waiting list --- */
  const [wForm, setWForm] = useState({ nama: "", pref: "any", durasi: 1 });
  const [wError, setWError] = useState("");
  const [ticket, setTicket] = useState(null);
  const [ahead, setAhead] = useState(2);
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const stamp = `${tgl(todayISO())}, ${pad(now.getHours())}.${pad(now.getMinutes())}`;

  function go(v) {
    setView(v);
    window.history.replaceState(null, "", window.location.pathname + (v === "waiting" ? "#antrean" : ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* --- hitung ringkasan booking --- */
  const table = TABLES.find((t) => t.id === selectedId);
  const malam = form.mulai >= MULAI_MALAM;
  const tarif = table ? (malam ? table.malam : table.siang) : 0;
  const selesai = form.mulai + Number(form.durasi);
  const lewatTutup = selesai > JAM_TUTUP;
  const total = tarif * Number(form.durasi);

  function setF(key, val) {
    setForm({ ...form, [key]: val });
    setError("");
  }

  function submitBooking(e) {
    e.preventDefault();
    if (!form.nama.trim()) return setError("Isi nama panggilan dulu ya.");
    if (lewatTutup) return setError(`Sesi melewati jam tutup (${jam(JAM_TUTUP % 24)}). Kurangi durasi atau pilih jam lebih awal.`);
    /* TODO: kirim ke Express, contoh:
       fetch("http://localhost:5000/api/booking", { method: "POST", headers: {"Content-Type":"application/json"},
         body: JSON.stringify({ mejaId: selectedId, ...form }) }).then(r => r.json()).then(setBooked) */
    setBooked({ kode: kode("B-"), nama: form.nama.trim() });
  }

  function submitWaiting(e) {
    e.preventDefault();
    if (!wForm.nama.trim()) return setWError("Isi nama panggilan dulu ya.");
    /* TODO: kirim ke API Express (POST /api/antrean) lalu simpan hasilnya di state ticket */
    setTicket({ kode: "A003", nama: wForm.nama.trim(), pref: wForm.pref, durasi: wForm.durasi });
    setAhead(2);
  }

  function refreshStatus() {
    /* TODO: ganti dengan fetch status antrean dari API */
    setRefreshing(true);
    setTimeout(() => {
      setAhead((a) => Math.max(0, a - 1));
      setRefreshing(false);
    }, 700);
  }

  const prefLabel = wForm.pref === "any" ? "meja mana saja" : TABLES.find((t) => String(t.id) === wForm.pref)?.nama;
  const tk = ticket || { kode: "A003", nama: "", pref: "any", durasi: 1 };
  const tkPref = tk.pref === "any" ? "meja mana saja" : TABLES.find((t) => String(t.id) === String(tk.pref))?.nama;

  return (
    <>
      <style>{css}</style>
      <Navbar />

      <main className="bpage">
        <div className="container">
          {/* ==================== VIEW: BOOKING ==================== */}
          {view === "booking" && (
            <>
              <div className="bhead">
                <div>
                  <p className="eyebrow eyebrow--dark">Billiard / Cek meja & booking</p>
                  <h1>Pilih meja. Siapkan permainanmu.</h1>
                  <p className="bhead__sub">
                    Status diperbarui oleh staf. Booking untuk meja kosong; daftar tunggu saat semua meja penuh.
                  </p>
                </div>
                <span className="bhead__stamp">Data contoh • {stamp}</span>
              </div>

              {/* kartu meja */}
              <div className="tgrid">
                {TABLES.map((t) => {
                  const free = t.status === "kosong";
                  const chosen = selectedId === t.id;
                  return (
                    <article key={t.id} className={`tcard ${chosen ? "is-chosen" : ""}`}>
                      <header>
                        <h2>{t.nama}</h2>
                        <span className={`badge badge--${t.status}`}>• {STATUS_LABEL[t.status]}</span>
                      </header>
                      <p className="tcard__price">
                        <strong>{rp(t.siang)}</strong>
                        <span>/ jam • tarif siang</span>
                      </p>
                      <p className="tcard__night">Malam {rp(t.malam)} / jam</p>
                      <p className="tcard__info">{t.info}</p>
                      {free ? (
                        <button
                          type="button"
                          className="btn btn--dark btn--block"
                          onClick={() => { setSelectedId(t.id); setBooked(null); }}
                        >
                          {chosen ? `Pilih ${t.nama} ✓` : `Pilih ${t.nama}`}
                        </button>
                      ) : (
                        <button type="button" className="btn btn--soft btn--block" disabled>Sedang digunakan</button>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* form + ringkasan */}
              {table ? (
                <div className="bgrid">
                  <section className="panel">
                    <h2>Booking {table.nama}</h2>
                    <ol className="steps">
                      <li className="on">01 Pilih meja</li>
                      <li className={booked ? "on" : "on"}>02 Isi booking</li>
                      <li className={booked ? "on" : ""}>03 Simpan kode</li>
                    </ol>

                    {booked ? (
                      <div className="done">
                        <p className="eyebrow eyebrow--dark">Booking berhasil</p>
                        <div className="done__code">{booked.kode}</div>
                        <p>
                          Atas nama <strong>{booked.nama}</strong> · {table.nama} · {tgl(form.tanggal)} · {jam(form.mulai)}–{jam(selesai % 24)}
                        </p>
                        <p className="muted">Simpan kode ini dan tunjukkan ke staf saat tiba. Pembayaran dilakukan di kasir.</p>
                        <button type="button" className="btn btn--soft" onClick={() => setBooked(null)}>Buat booking lain</button>
                      </div>
                    ) : (
                      <form onSubmit={submitBooking} noValidate>
                        <div className="fgrid">
                          <label className="field">
                            <span>Nama panggilan</span>
                            <input type="text" placeholder="Pemain demo" value={form.nama} onChange={(e) => setF("nama", e.target.value)} />
                          </label>
                          <label className="field">
                            <span>Tanggal kunjungan</span>
                            <input type="date" min={todayISO()} value={form.tanggal} onChange={(e) => setF("tanggal", e.target.value)} />
                          </label>
                          <label className="field">
                            <span>Jam mulai</span>
                            <select value={form.mulai} onChange={(e) => setF("mulai", Number(e.target.value))}>
                              {JAM_OPTIONS.map((h) => <option key={h} value={h}>{jam(h)}</option>)}
                            </select>
                          </label>
                          <label className="field">
                            <span>Durasi bermain</span>
                            <select value={form.durasi} onChange={(e) => setF("durasi", Number(e.target.value))}>
                              {DURASI_OPTIONS.map((d) => <option key={d} value={d}>{d} jam</option>)}
                            </select>
                          </label>
                        </div>
                        <p className="hint">Nama panggilan digunakan staf untuk memanggil giliranmu.</p>
                        {error && <p className="error" role="alert">{error}</p>}
                        <button type="submit" className="btn btn--dark btn--block">Buat booking ↗</button>
                      </form>
                    )}
                  </section>

                  <aside className="panel panel--mint">
                    <h2>Ringkasan booking</h2>
                    <p className="sum__top"><strong>{table.nama} • Tarif {malam ? "malam" : "siang"}</strong></p>
                    <p className="sum__date">
                      {tgl(form.tanggal)} / {jam(form.mulai)}–{lewatTutup ? "…" : jam(selesai % 24)}
                    </p>
                    <hr />
                    <p className="sum__label">Estimasi biaya</p>
                    <p className="sum__total">{rp(total)}</p>
                    <p className="sum__pay">Pembayaran dilakukan di kasir.</p>
                    <p className="muted">
                      Saat giliran tiba, toleransi maksimal 10 menit. Jika terlambat, staf dapat memberikan giliran kepada antrean berikutnya.
                    </p>
                  </aside>
                </div>
              ) : (
                <div className="panel full-note">
                  <h2>Semua meja sedang terpakai</h2>
                  <p className="muted">Masuk daftar tunggu supaya giliranmu aman.</p>
                </div>
              )}

              <div className="stampbar">
                <p className="eyebrow">Main lagi, untung lagi.</p>
                <p>Main minimal 1 jam = 1 stempel. Kumpulkan 10 stempel untuk gratis main 1 jam.</p>
              </div>
              <button type="button" className="textlink" onClick={() => go("waiting")}>
                Semua meja penuh? Masuk daftar tunggu ↗
              </button>
            </>
          )}

          {/* ==================== VIEW: DAFTAR TUNGGU ==================== */}
          {view === "waiting" && (
            <>
              <div className="bhead">
                <div>
                  <p className="eyebrow eyebrow--dark">Billiard / Waiting list</p>
                  <h1>Meja penuh? Amankan giliranmu.</h1>
                  <p className="bhead__sub">
                    Masuk daftar tunggu, simpan kode antrean, lalu pantau giliranmu di halaman ini.
                  </p>
                </div>
              </div>

              <div className="alert">
                <div>
                  <h3>Semua meja sedang terpakai</h3>
                  <p>{TABLES.map((t) => `${t.nama} • Terpakai`).join("  /  ")}</p>
                </div>
                <span>Skenario demo • Data contoh</span>
              </div>

              <div className="wgrid">
                <section className="panel">
                  <h2>Daftar antrean</h2>
                  <form onSubmit={submitWaiting} noValidate>
                    <label className="field">
                      <span>Nama panggilan</span>
                      <input
                        type="text"
                        placeholder="Pemain demo"
                        value={wForm.nama}
                        onChange={(e) => { setWForm({ ...wForm, nama: e.target.value }); setWError(""); }}
                      />
                    </label>
                    <div className="fgrid">
                      <label className="field">
                        <span>Preferensi meja</span>
                        <select value={wForm.pref} onChange={(e) => setWForm({ ...wForm, pref: e.target.value })}>
                          <option value="any">Meja mana saja</option>
                          {TABLES.map((t) => <option key={t.id} value={t.id}>{t.nama}</option>)}
                        </select>
                      </label>
                      <label className="field">
                        <span>Durasi</span>
                        <select value={wForm.durasi} onChange={(e) => setWForm({ ...wForm, durasi: Number(e.target.value) })}>
                          {DURASI_OPTIONS.map((d) => <option key={d} value={d}>{d} jam</option>)}
                        </select>
                      </label>
                    </div>
                    {wError && <p className="error" role="alert">{wError}</p>}
                    <button type="submit" className="btn btn--dark btn--block">Masuk daftar tunggu ↗</button>
                    <p className="hint">Tidak ada pembayaran online. Bayar saat di kasir.</p>
                  </form>
                </section>

                <aside className="ticket" aria-live="polite">
                  <p className="eyebrow">{ticket ? "Tiket antreanmu" : "Contoh tiket setelah mendaftar"}</p>
                  <div className="ticket__code">{tk.kode}</div>
                  {ahead === 0 && ticket ? (
                    <>
                      <h3>Giliranmu tiba!</h3>
                      <p>Datang ke kasir dalam 10 menit{ticket ? `, atas nama ${tk.nama}` : ""}.</p>
                    </>
                  ) : (
                    <>
                      <h3>Menunggu giliran</h3>
                      <p>
                        Urutan ke-{ahead + 1} &nbsp;•&nbsp; {ahead} antrean di depanmu<br />
                        Preferensi: {tkPref} / Durasi: {tk.durasi} jam
                      </p>
                    </>
                  )}
                  {ticket && <p className="ticket__name">Atas nama {tk.nama}</p>}
                  <div className="ticket__foot">
                    <p>Simpan kode ini. Perkiraan waktu dapat berubah sesuai durasi sesi dan pembaruan dari staf.</p>
                    <button type="button" className="ticket__refresh" onClick={refreshStatus} disabled={!ticket}>
                      Perbarui status <i className={refreshing ? "spin" : ""}>↻</i>
                    </button>
                  </div>
                </aside>
              </div>

              <div className="tolerance">
                <div className="tolerance__big">10 menit</div>
                <div>
                  <h3>Waktu toleransi saat giliran tiba</h3>
                  <p>
                    Datang dan konfirmasi ke staf maksimal 10 menit setelah dipanggil. Jika terlambat, giliran dapat diberikan kepada antrean berikutnya. Pantau halaman ini; notifikasi otomatis belum termasuk dalam MVP.
                  </p>
                </div>
              </div>
              <button type="button" className="textlink" onClick={() => go("booking")}>
                ← Kembali cek meja & booking
              </button>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Billiard;