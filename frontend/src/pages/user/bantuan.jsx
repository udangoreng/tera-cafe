import { useState, useRef, useEffect } from "react";

/* ============================================================
   HALAMAN BANTUAN & SARAN TERA — satu file (struktur + CSS + JS)
   Isi: form kritik & saran anonim + Asisten Tera (chat).
   Alamat: /bantuan   |   Tidak butuh foto.
   Asisten & form masih data contoh (lihat TODO untuk sambung ke Express).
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

/* ---------- BANTUAN PAGE ---------- */
.hpage { background: var(--cream); padding: 56px 0 70px; }
.hpage h1 { color: var(--green); font-size: clamp(2.2rem, 5.2vw, 4rem); }
.hhead { margin-bottom: 36px; }
.hhead__sub { color: var(--muted); margin-top: 14px; max-width: 58ch; }

.hgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: stretch; scroll-margin-top: 90px; }
.hcard { background: #fff; border: 1px solid #e6dcc8; border-radius: 16px; padding: 30px; display: flex; flex-direction: column; scroll-margin-top: 100px; }
.hcard h2 { color: var(--green); font-size: 2rem; margin-bottom: 18px; }
.hcard form { display: flex; flex-direction: column; flex: 1; }

.privacy { background: var(--mint); border-radius: 10px; padding: 16px 18px; margin-bottom: 22px; }
.privacy strong { color: var(--green); font-size: .95rem; }
.privacy p { font-size: .8rem; color: var(--muted); margin-top: 6px; }

.field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 18px; }
.field span { font-size: .8rem; font-weight: 700; color: var(--green); }
.field input, .field select, .field textarea { width: 100%; font: inherit; font-size: .95rem; color: var(--ink); background: var(--cream); border: 1.5px solid #e6dcc8; border-radius: 8px; padding: 13px 14px; transition: border-color .2s; }
.field textarea { resize: vertical; min-height: 170px; line-height: 1.5; }
.field select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 34px; }
.field input:focus, .field select:focus, .field textarea:focus { outline: none; border-color: var(--green); }
.counter { align-self: flex-end; font-size: .75rem; color: var(--muted); margin: -8px 0 10px; font-variant-numeric: tabular-nums; }
.hint { font-size: .78rem; color: var(--muted); margin: 6px 0 14px; }
.hcard form .btn { margin-top: auto; }
.error { background: #fde0d0; color: #9a3d10; padding: 10px 14px; border-radius: 8px; font-size: .85rem; margin-bottom: 8px; }
.warn { background: #fff0c2; color: #7a5a00; padding: 10px 14px; border-radius: 8px; font-size: .85rem; margin-bottom: 8px; }

.thanks { display: grid; gap: 14px; justify-items: start; padding: 10px 0 20px; }
.thanks__icon { width: 56px; height: 56px; border-radius: 50%; background: var(--orange); color: #fff; display: grid; place-items: center; font-size: 1.6rem; font-weight: 700; }
.thanks h3 { font-size: 2rem; color: var(--green); }
.thanks p { color: var(--muted); max-width: 40ch; }

/* chat */
.hcard--chat { padding: 0; overflow: hidden; }
.chat__head { background: var(--green); color: #fff; padding: 22px 28px; }
.chat__head h2 { color: #fff; font-family: var(--sans); font-weight: 700; font-size: 1.35rem; margin: 0 0 4px; }
.chat__head p { font-size: .8rem; color: #b9c9c1; }
.chat__body { flex: 1; min-height: 330px; max-height: 460px; overflow-y: auto; padding: 22px 24px; display: flex; flex-direction: column; gap: 12px; scroll-behavior: smooth; }
.chat__label { font-size: .65rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
.msg { max-width: 82%; border-radius: 14px; padding: 14px 18px; font-size: .9rem; line-height: 1.55; white-space: pre-line; animation: pop .25s ease; }
.msg--bot { background: var(--cream); color: var(--ink); align-self: flex-start; border-bottom-left-radius: 4px; }
.msg--me { background: var(--green); color: #fff; align-self: flex-end; border-bottom-right-radius: 4px; }
.msg__action { display: block; margin-top: 12px; background: var(--mint); color: var(--green); font-weight: 700; font-size: .85rem; padding: 10px 14px; border-radius: 8px; white-space: normal; transition: background .2s; }
.msg__action:hover { background: #d2dfcd; }
@keyframes pop { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.typing { display: flex; gap: 5px; padding: 16px 18px; }
.typing i { width: 7px; height: 7px; border-radius: 50%; background: #9aa59f; animation: blink 1s infinite; }
.typing i:nth-child(2) { animation-delay: .15s; }
.typing i:nth-child(3) { animation-delay: .3s; }
@keyframes blink { 0%, 80%, 100% { opacity: .3; } 40% { opacity: 1; } }

.chat__foot { padding: 0 24px 22px; }
.chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 12px; scrollbar-width: none; }
.chips::-webkit-scrollbar { display: none; }
.chips button { flex: none; background: transparent; border: 1.5px solid #d9ceb8; border-radius: 99px; padding: 7px 14px; font: inherit; font-size: .78rem; color: var(--green); cursor: pointer; transition: background .2s, border-color .2s; }
.chips button:hover:not(:disabled) { background: var(--mint); border-color: var(--green); }
.chips button:disabled { opacity: .5; cursor: not-allowed; }
.chat__form { display: flex; gap: 10px; }
.chat__form input { flex: 1; min-width: 0; font: inherit; font-size: .92rem; background: var(--cream); border: 1.5px solid #e6dcc8; border-radius: 8px; padding: 13px 14px; }
.chat__form input:focus { outline: none; border-color: var(--green); }
.chat__foot .hint { margin: 10px 0 0; }

.flow { display: flex; flex-wrap: wrap; background: var(--mint); border-radius: 12px; padding: 18px 26px; margin-top: 24px; gap: 8px 0; font-size: .85rem; color: var(--green); }
.flow li { display: flex; align-items: center; }
.flow li + li::before { content: "/"; margin: 0 18px; color: #9db0a2; }
.flow b { margin: 0 6px; color: var(--orange-dark); }

.nav__links a.is-active:not(.btn) { color: var(--orange); }

@media (max-width: 960px) {
  .hgrid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .nav__burger { display: flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta { margin-top: 14px; }
  .hpage { padding: 36px 0 50px; }
  .hcard { padding: 24px 18px; }
  .hcard--chat { padding: 0; }
  .chat__head { padding: 18px; }
  .chat__body { padding: 18px 14px; min-height: 300px; }
  .chat__foot { padding: 0 14px 18px; }
  .msg { max-width: 92%; }
  .flow { flex-direction: column; padding: 16px 18px; }
  .flow li + li::before { display: none; }
  .footer__grid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .msg, .typing i { animation: none; }
  .chat__body { scroll-behavior: auto; }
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

/* ---------------- DATA ---------------- */
const TOPIK = ["Pelayanan", "Makanan & minuman", "Meja billiard", "Kebersihan & fasilitas", "Harga", "Lainnya"];
const MAX_CHAR = 1000;
const PII = /(\+?62|\b0)\s?8[\d\s-]{7,}|\S+@\S+\.\S+/; // nomor HP atau email

const QUICK = ["Berapa tarif Meja 02?", "Jam buka Tera?", "Cara booking meja?", "Info stempel gratis"];

const GREETING = { from: "bot", text: "Halo! Saya bantu informasi Tera.\nMau lihat menu atau cek tarif billiard?" };
const DEMO = [
  GREETING,
  { from: "me", text: "Berapa tarif Meja 02?" },
  {
    from: "bot",
    text: "Meja 02: siang Rp20.000/jam dan malam Rp25.000/jam. Batas tarif siang/malam dapat dikonfirmasi ke staf. Pembayaran di kasir.\n\nUntuk reservasi, gunakan halaman booking.",
    action: { label: "Buka cek meja & booking", href: "/billiard" },
  },
];

/* Jawaban asisten masih berbasis kata kunci (data contoh).
   TODO: ganti dengan fetch ke API Express, contoh:
   fetch("http://localhost:5000/api/asisten", { method: "POST", ... }) */
function jawab(q) {
  const t = q.toLowerCase();
  const booking = { label: "Buka cek meja & booking", href: "/billiard" };

  if (/\b(halo|hai|hi|hello|permisi)\b/.test(t)) return { text: "Halo! Tanya apa saja seputar menu, tarif billiard, booking, atau aturan di Tera." };

  if (/tarif|biaya|harga meja|per jam|berapa.*(meja|jam)/.test(t)) {
    const m = t.match(/meja\s*0?([123])/);
    if (m && m[1] === "1") return { text: "Meja 01: siang Rp30.000/jam dan malam Rp35.000/jam. Batas tarif siang/malam dapat dikonfirmasi ke staf. Pembayaran di kasir.", action: booking };
    if (m) return { text: `Meja 0${m[1]}: siang Rp20.000/jam dan malam Rp25.000/jam. Batas tarif siang/malam dapat dikonfirmasi ke staf. Pembayaran di kasir.\n\nUntuk reservasi, gunakan halaman booking.`, action: booking };
    return { text: "Meja 01: siang Rp30.000 dan malam Rp35.000 per jam.\nMeja 02 & 03: siang Rp20.000 dan malam Rp25.000 per jam.\n\nPembayaran dilakukan di kasir.", action: booking };
  }
  if (/booking|reservasi|pesan meja|antre|antri|tunggu|penuh/.test(t))
    return { text: "Pilih meja yang kosong lalu isi nama, tanggal, jam, dan durasi. Kalau semua meja penuh, kamu bisa masuk daftar tunggu. Toleransi saat giliran tiba maksimal 10 menit.", action: booking };
  if (/stempel|gratis|promo|member|loyalty/.test(t))
    return { text: "Main minimal 1 jam = 1 stempel. Kumpulkan 10 stempel untuk gratis main 1 jam." };
  if (/menu|makan|minum|kopi|matcha|snack|teh|tea|nasi/.test(t))
    return { text: "Ada kopi & espresso, signature drinks, tea, milk & matcha, makanan, dan snacks. Daftar lengkap dengan harga ada di halaman Menu.", action: { label: "Lihat halaman menu", href: "/menu" } };
  if (/buka|tutup|jam operasional|operasional/.test(t))
    return { text: "Tera buka setiap hari pukul 10.00–24.00 (data contoh, konfirmasi ke staf untuk jam khusus)." };
  if (/lokasi|alamat|dimana|di mana|magetan|maps/.test(t))
    return { text: "Tera Cafe & Billiard ada di Magetan, Jawa Timur. Petunjuk arahnya ada di bagian bawah beranda.", action: { label: "Ke beranda", href: "/" } };
  if (/kritik|saran|keluh|komplain|masukan|lapor/.test(t))
    return { text: "Silakan tulis lewat formulir kritik & saran anonim. Masukanmu langsung dibaca owner, tanpa nama atau kontak.", action: { label: "Ke formulir saran", href: "#saran" } };

  return { text: "Maaf, aku hanya bisa membantu seputar Tera: menu, tarif, booking, dan aturan billiard. Ada hal lain tentang Tera yang mau ditanyakan?" };
}

/* ---------------- HALAMAN BANTUAN ---------------- */
function Bantuan() {
  /* --- saran anonim --- */
  const [topik, setTopik] = useState("");
  const [pesan, setPesan] = useState("");
  const [error, setError] = useState("");
  const [terkirim, setTerkirim] = useState(false);
  const adaPII = PII.test(pesan);

  function kirimSaran(e) {
    e.preventDefault();
    if (pesan.trim().length < 10) return setError("Tulis minimal 10 karakter ya, supaya masukanmu bisa dipahami.");
    if (adaPII) return setError("Sepertinya ada nomor telepon atau email di pesanmu. Hapus dulu agar tetap anonim.");
    /* TODO: kirim ke Express, contoh:
       fetch("http://localhost:5000/api/saran", { method: "POST", headers: {"Content-Type":"application/json"},
         body: JSON.stringify({ topik, pesan }) }) */
    setTerkirim(true);
  }

  function ulang() {
    setTopik(""); setPesan(""); setError(""); setTerkirim(false);
  }

  /* --- asisten --- */
  const [messages, setMessages] = useState(DEMO);
  const [demo, setDemo] = useState(true);
  const [teks, setTeks] = useState("");
  const [typing, setTyping] = useState(false);
  const boxRef = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages, typing]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function kirim(q) {
    const val = q.trim();
    if (!val || typing) return;
    const dasar = demo ? [GREETING] : messages;
    setDemo(false);
    setMessages([...dasar, { from: "me", text: val }]);
    setTeks("");
    setTyping(true);
    timer.current = setTimeout(() => {
      setMessages((m) => [...m, { from: "bot", ...jawab(val) }]);
      setTyping(false);
    }, 650);
  }

  return (
    <>
      <style>{css}</style>
      <Navbar />

      <main className="hpage">
        <div className="container">
          <div className="hhead">
            <p className="eyebrow eyebrow--dark">Bantuan & saran / Tera mendengarkan</p>
            <h1>Ada yang ingin kamu sampaikan?</h1>
            <p className="hhead__sub">
              Temukan informasi seputar Tera, atau bagikan pengalamanmu tanpa mencantumkan identitas.
            </p>
          </div>

          <div className="hgrid">
            {/* ============ SARAN ANONIM ============ */}
            <section id="saran" className="hcard">
              <h2>Kritik & saran anonim</h2>

              {terkirim ? (
                <div className="thanks">
                  <div className="thanks__icon" aria-hidden="true">✓</div>
                  <h3>Terima kasih sudah bercerita.</h3>
                  <p>Masukanmu sudah terkirim ke owner Tera, tanpa nama dan tanpa kontak.</p>
                  <button type="button" className="btn btn--soft" onClick={ulang}>Kirim masukan lain</button>
                </div>
              ) : (
                <form onSubmit={kirimSaran} noValidate>
                  <div className="privacy">
                    <strong>Tanpa nama, nomor telepon, atau email.</strong>
                    <p>Masukanmu membantu owner memperbaiki pelayanan Tera.</p>
                  </div>

                  <label className="field">
                    <span>Topik masukan</span>
                    <select value={topik} onChange={(e) => setTopik(e.target.value)}>
                      <option value="">Pilih topik (opsional)</option>
                      {TOPIK.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>

                  <label className="field">
                    <span>Pesanmu</span>
                    <textarea
                      rows="7"
                      maxLength={MAX_CHAR}
                      placeholder="Ceritakan pengalaman, kritik, atau saranmu untuk Tera..."
                      value={pesan}
                      onChange={(e) => { setPesan(e.target.value); setError(""); }}
                    />
                  </label>
                  <p className="counter">{pesan.length} / {MAX_CHAR.toLocaleString("id-ID")} karakter</p>

                  {adaPII && !error && <p className="warn" role="status">Sepertinya ada nomor telepon atau email di pesanmu. Hapus dulu agar tetap anonim.</p>}
                  {error && <p className="error" role="alert">{error}</p>}
                  <p className="hint">Hindari mencantumkan data pribadi di dalam pesan.</p>
                  <button type="submit" className="btn btn--dark btn--block">Kirim masukan anonim ↗</button>
                </form>
              )}
            </section>

            {/* ============ ASISTEN ============ */}
            <section className="hcard hcard--chat">
              <header className="chat__head">
                <h2>Asisten Tera</h2>
                <p>Tanya menu, tarif, dan aturan billiard.</p>
              </header>

              <div className="chat__body" ref={boxRef} aria-live="polite">
                {demo && <p className="chat__label">Contoh percakapan</p>}
                {messages.map((m, i) => (
                  <div key={i} className={`msg msg--${m.from}`}>
                    <p>{m.text}</p>
                    {m.action && (
                      <a className="msg__action" href={m.action.href}>{m.action.label} ↗</a>
                    )}
                  </div>
                ))}
                {typing && (
                  <div className="msg msg--bot typing" aria-label="Asisten sedang mengetik">
                    <i /><i /><i />
                  </div>
                )}
              </div>

              <div className="chat__foot">
                <div className="chips">
                  {QUICK.map((q) => (
                    <button key={q} type="button" onClick={() => kirim(q)} disabled={typing}>{q}</button>
                  ))}
                </div>
                <form className="chat__form" onSubmit={(e) => { e.preventDefault(); kirim(teks); }}>
                  <input
                    type="text"
                    placeholder="Tulis pertanyaan seputar Tera..."
                    value={teks}
                    onChange={(e) => setTeks(e.target.value)}
                    aria-label="Pertanyaan untuk asisten"
                  />
                  <button type="submit" className="btn btn--dark" disabled={!teks.trim() || typing}>Kirim</button>
                </form>
                <p className="hint">Asisten dibatasi pada informasi Tera.</p>
              </div>
            </section>
          </div>

          {/* ============ ALUR ============ */}
          <ul className="flow">
            <li>Info <b>→</b> jawaban Tera</li>
            <li>Booking <b>→</b> cek meja</li>
            <li>Keluhan <b>→</b> masukan untuk owner</li>
            <li>Di luar konteks <b>→</b> ditolak dengan sopan</li>
          </ul>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Bantuan;