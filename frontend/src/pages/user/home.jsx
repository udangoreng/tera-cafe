import { useState, useRef, useEffect } from "react";

/* ============================================================
   BERANDA TERA — satu file (struktur + CSS + JS), seperti beranda.blade.php
   GAMBAR: simpan di  frontend/public/images/  lalu ganti nama di objek IMG.
   Ada tombol chat "Asisten Tera" melayang di pojok kanan bawah (komponen ChatWidget).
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

/* ---------- Hero ---------- */
.hero { background: radial-gradient(900px 500px at 85% 20%, rgba(60,196,223,.12), transparent 60%), var(--green); padding: 70px 0 90px; overflow: hidden; }
.hero__grid { display: grid; grid-template-columns: 1.05fr 1fr; gap: 50px; align-items: center; }
.hero__lead { color: #cfdad4; max-width: 46ch; margin: 22px 0 28px; }
.hero__btns { display: flex; flex-wrap: wrap; gap: 12px; }
.hero__meta { margin-top: 34px; font-size: .75rem; letter-spacing: .12em; text-transform: uppercase; color: #8fa49b; }
.hero__visual { position: relative; padding-bottom: 50px; }
.hero__photo { aspect-ratio: 4 / 3.4; background: #1d443c; border-radius: 120px 18px 18px 18px; overflow: hidden; }
.hero__photo img { width: 100%; height: 100%; object-fit: cover; }
.hero__polaroid { position: absolute; left: -28px; bottom: 0; width: 34%; background: #fff; padding: 8px 8px 26px; border-radius: 6px; transform: rotate(-7deg); box-shadow: 0 18px 40px rgba(0,0,0,.35); }
.hero__polaroid img { aspect-ratio: 3/4; width: 100%; object-fit: cover; background: #bfe9f2; }
.sticker { position: absolute; top: -26px; right: -8px; width: 104px; height: 104px; border-radius: 50%; background: var(--orange); color: #fff; display: grid; place-items: center; text-align: center; font-family: var(--serif); font-size: 1.1rem; font-weight: 600; line-height: 1.05; transform: rotate(14deg); animation: spin 18s linear infinite; }
@keyframes spin { to { transform: rotate(374deg); } }

/* ---------- Marquee ---------- */
.marquee { background: var(--orange); color: var(--green-deep); overflow: hidden; padding: 14px 0; border-block: 3px solid var(--green-deep); }
.marquee__track { display: flex; gap: 0; width: max-content; animation: scroll 32s linear infinite; }
.marquee__track span { white-space: nowrap; font-weight: 700; font-size: .8rem; letter-spacing: .14em; text-transform: uppercase; }
.marquee__track i { font-style: normal; margin: 0 28px; }
@keyframes scroll { to { transform: translateX(-50%); } }

/* ---------- Sections ---------- */
.section { padding: 90px 0; }
.section--tight { padding: 50px 0; }
.section--cream { background: var(--cream); }
.section--green { background: var(--green); color: #fff; }
.section__sub { color: var(--muted); margin-top: 12px; max-width: 52ch; }
.light { color: #fff; }
.light-sub { color: #aabbb3; }
.section__head { display: flex; justify-content: space-between; align-items: flex-end; gap: 20px; margin-bottom: 36px; flex-wrap: wrap; }

/* ---------- Tables ---------- */
.tables { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-top: 36px; }
.table-card { background: #fff; border-radius: 16px; padding: 22px; display: flex; flex-direction: column; gap: 6px; border: 1px solid #e6dcc8; transition: transform .25s, box-shadow .25s; }
.table-card:hover { transform: translateY(-4px); box-shadow: 0 16px 30px rgba(16,48,42,.12); }
.table-card header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.table-card p { font-size: .88rem; color: var(--muted); }
.table-card strong { color: var(--ink); }
.table-card .btn { margin-top: 14px; }
.badge { font-size: .72rem; font-weight: 700; padding: 5px 12px; border-radius: 99px; }
.badge--kosong { background: #d8f0dc; color: #1c6b36; }
.badge--terpakai { background: #fde0d0; color: #b04a17; }
.badge--antrean { background: #fff0c2; color: #8a6400; }
.tables__foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 20px; color: var(--muted); }

/* ---------- About ---------- */
.about { display: grid; grid-template-columns: 1.3fr 1fr; gap: 60px; align-items: center; border-top: 1px solid #d9ceb8; padding-top: 50px; }
.about__title { color: var(--green); font-size: clamp(1.9rem, 4vw, 2.8rem); }
.about__side p { color: var(--muted); }
.stats { margin-top: 20px; display: grid; gap: 10px; }
.stats li { padding-left: 14px; border-left: 3px solid var(--orange); font-size: .9rem; }
.stats strong { font-family: var(--serif); font-size: 1.4rem; margin-right: 6px; color: var(--green); }

/* ---------- Cards ---------- */
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
.card__img { position: relative; aspect-ratio: 4/3.4; border-radius: 18px; overflow: hidden; background: #d8cfba; margin-bottom: 16px; }
.card__img img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
.card:hover .card__img img { transform: scale(1.06); }
.card__tag { position: absolute; top: 12px; left: 12px; background: var(--cream); font-size: .65rem; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; padding: 5px 10px; border-radius: 6px; }
.card h3 { color: var(--green); }
.card p { color: var(--muted); font-size: .9rem; }

/* ---------- Trio (ngopi main abadikan) ---------- */
.trio { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 24px; margin-top: 44px; align-items: stretch; }
.trio__text { display: flex; flex-direction: column; gap: 10px; justify-content: center; }
.trio__text p:not(.eyebrow) { color: #aabbb3; font-size: .9rem; }
.trio__img { border-radius: 16px; overflow: hidden; background: #1d443c; min-height: 300px; }
.trio__img img { width: 100%; height: 100%; object-fit: cover; }

/* ---------- Gallery ---------- */
.gallery { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
.gallery figure { overflow: hidden; }
.gallery img { aspect-ratio: 4/3; width: 100%; object-fit: cover; border-radius: 14px; background: #d8cfba; }
.gallery figcaption { font-family: var(--serif); font-style: italic; margin-top: 10px; color: var(--muted); }
.gallery figure:nth-child(2) { margin-top: 28px; }

/* ---------- Feedback & CTA ---------- */
.feedback { background: var(--mint); padding: 50px 0; }
.feedback__inner { display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
.feedback p:not(.eyebrow) { color: var(--muted); margin-top: 6px; }
.cta { background: var(--orange); padding: 80px 0; color: var(--green-deep); }
.cta .eyebrow { color: var(--green-deep); opacity: .75; }
.cta__grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 60px; align-items: center; }
.cta h2 { color: var(--green-deep); font-size: clamp(2.2rem, 5vw, 3.8rem); margin-bottom: 14px; }
.cta__info { border-left: 1px solid rgba(10,33,29,.3); padding-left: 40px; display: grid; gap: 8px; }

/* ---------- Footer ---------- */
.footer { background: var(--green); color: #cfd9d3; padding: 60px 0 24px; }
.footer__grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 40px; }
.footer__tag { font-family: var(--serif); font-style: italic; margin-top: 14px; }
.footer h4 { font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--orange); margin-bottom: 12px; }
.footer a { display: block; padding: 4px 0; font-size: .9rem; }
.footer a:hover { color: var(--orange); }
.footer__bottom { display: flex; justify-content: space-between; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,.1); font-size: .75rem; color: #8fa49b; gap: 10px; flex-wrap: wrap; }

/* ================= RESPONSIVE ================= */
@media (max-width: 960px) {
  .hero__grid, .about, .cta__grid { grid-template-columns: 1fr; gap: 40px; }
  .hero__polaroid { left: 8px; }
  .tables, .cards { grid-template-columns: 1fr 1fr; }
  .trio { grid-template-columns: 1fr 1fr; }
  .trio__img { min-height: 240px; }
  .cta__info { border-left: 0; padding-left: 0; border-top: 1px solid rgba(10,33,29,.3); padding-top: 28px; }
}

@media (max-width: 720px) {
  .nav__burger { display: flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta { margin-top: 14px; }
  .hero { padding: 40px 0 60px; }
  .section { padding: 60px 0; }
  .tables, .cards, .gallery { grid-template-columns: 1fr; }
  .trio { grid-template-columns: 1fr; }
  .trio__img { order: 0; }
  .gallery figure:nth-child(2) { margin-top: 0; }
  .footer__grid { grid-template-columns: 1fr; }
  .sticker { width: 84px; height: 84px; font-size: .9rem; right: 0; }
  .hero__polaroid { left: 0; width: 38%; }
  .hero__btns .btn { flex: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .sticker, .marquee__track { animation: none; }
  html { scroll-behavior: auto; }
  .btn, .table-card, .card__img img { transition: none; }
}

/* ---------- CHAT WIDGET (Asisten Tera) ---------- */
.cw { position: fixed; right: 22px; bottom: 22px; z-index: 60; font-family: var(--sans); }
.cw__fab { position: relative; width: 62px; height: 62px; border-radius: 50%; border: 0; background: var(--orange); color: #fff; cursor: pointer; display: grid; place-items: center; box-shadow: 0 12px 30px rgba(10,33,29,.35); transition: transform .2s, background .2s; }
.cw__fab:hover { transform: translateY(-3px) scale(1.04); background: var(--orange-dark); }
.cw__fab.is-open { background: var(--green); }
.cw__fab svg { width: 28px; height: 28px; }
.cw__fab.is-idle::before { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--orange); animation: cwping 2.6s ease-out infinite; }
@keyframes cwping { 0% { transform: scale(1); opacity: .7; } 100% { transform: scale(1.55); opacity: 0; } }
.cw__dot { position: absolute; top: 3px; right: 3px; width: 15px; height: 15px; border-radius: 50%; background: var(--aqua); border: 2px solid #fff; }
.cw__tip { position: absolute; right: 76px; bottom: 14px; background: #fff; color: var(--green); font-size: .84rem; font-weight: 700; padding: 11px 16px; border-radius: 14px 14px 4px 14px; box-shadow: 0 10px 30px rgba(10,33,29,.22); white-space: nowrap; animation: cwpop .35s ease; }

.cw__panel { position: absolute; right: 0; bottom: 78px; width: min(390px, calc(100vw - 24px)); height: min(600px, calc(100vh - 120px)); height: min(600px, calc(100dvh - 120px)); display: flex; flex-direction: column; background: #fff; border-radius: 22px; overflow: hidden; box-shadow: 0 30px 70px rgba(10,33,29,.38); border: 1px solid rgba(16,48,42,.12); transform-origin: bottom right; animation: cwopen .28s cubic-bezier(.2,.8,.2,1); }
@keyframes cwopen { from { opacity: 0; transform: translateY(14px) scale(.94); } to { opacity: 1; transform: none; } }
@keyframes cwpop { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.cw__head { flex: none; display: flex; align-items: center; gap: 12px; padding: 16px 16px 16px 18px; color: #fff; background: radial-gradient(260px 120px at 100% 0%, rgba(60,196,223,.22), transparent 70%), linear-gradient(135deg, #15403a, var(--green)); }
.cw__avatar { position: relative; flex: none; width: 44px; height: 44px; border-radius: 50%; background: var(--orange); display: grid; place-items: center; font-family: var(--serif); font-weight: 600; font-size: 1.7rem; line-height: 1; padding-bottom: 4px; }
.cw__avatar::after { content: ""; position: absolute; right: 0; bottom: 1px; width: 12px; height: 12px; border-radius: 50%; background: #4cd27a; border: 2px solid var(--green); }
.cw__head h2 { font-family: var(--sans); font-size: 1.02rem; font-weight: 700; line-height: 1.2; letter-spacing: 0; }
.cw__head p { font-size: .76rem; color: #b9c9c1; margin-top: 2px; }
.cw__close { margin-left: auto; flex: none; width: 36px; height: 36px; border-radius: 50%; border: 0; background: rgba(255,255,255,.12); color: #fff; font-size: .95rem; cursor: pointer; transition: background .2s; }
.cw__close:hover { background: var(--orange); }

.cw__body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 18px 16px; display: flex; flex-direction: column; gap: 10px; background: var(--cream); scroll-behavior: smooth; }
.cw__msg { max-width: 86%; border-radius: 16px; padding: 11px 15px; font-size: .88rem; line-height: 1.5; white-space: pre-line; animation: cwpop .25s ease; }
.cw__msg--bot { align-self: flex-start; background: #fff; color: var(--ink); border-bottom-left-radius: 4px; box-shadow: 0 1px 3px rgba(16,48,42,.1); }
.cw__msg--me { align-self: flex-end; background: var(--green); color: #fff; border-bottom-right-radius: 4px; }
.cw__action { display: block; margin-top: 10px; background: var(--mint); color: var(--green); font-weight: 700; font-size: .82rem; padding: 9px 12px; border-radius: 8px; white-space: normal; transition: background .2s; }
.cw__action:hover { background: #d2dfcd; }
.cw__typing { display: flex; gap: 5px; padding: 15px 17px; }
.cw__typing i { width: 7px; height: 7px; border-radius: 50%; background: #9aa59f; animation: cwblink 1s infinite; }
.cw__typing i:nth-child(2) { animation-delay: .15s; }
.cw__typing i:nth-child(3) { animation-delay: .3s; }
@keyframes cwblink { 0%, 80%, 100% { opacity: .3; } 40% { opacity: 1; } }

.cw__foot { flex: none; background: #fff; border-top: 1px solid #eee5d3; padding: 10px 14px 12px; }
.cw__chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 10px; scrollbar-width: none; }
.cw__chips::-webkit-scrollbar { display: none; }
.cw__chips button { flex: none; background: transparent; border: 1.5px solid #d9ceb8; border-radius: 99px; padding: 6px 13px; font: inherit; font-size: .76rem; color: var(--green); cursor: pointer; transition: background .2s, border-color .2s; }
.cw__chips button:hover:not(:disabled) { background: var(--mint); border-color: var(--green); }
.cw__chips button:disabled { opacity: .5; cursor: not-allowed; }
.cw__form { display: flex; gap: 8px; }
.cw__form input { flex: 1; min-width: 0; font: inherit; font-size: .9rem; color: var(--ink); background: var(--cream); border: 1.5px solid #e6dcc8; border-radius: 99px; padding: 11px 16px; }
.cw__form input:focus { outline: none; border-color: var(--green); }
.cw__send { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 0; background: var(--orange); color: #fff; font-size: 1rem; cursor: pointer; transition: background .2s, transform .2s; }
.cw__send:hover:not(:disabled) { background: var(--orange-dark); transform: scale(1.06); }
.cw__send:disabled { opacity: .45; cursor: not-allowed; }
.cw__hint { font-size: .7rem; color: var(--muted); margin-top: 8px; text-align: center; }

@media (max-width: 720px) {
  .cw { right: 14px; bottom: 14px; }
  .cw__fab { width: 56px; height: 56px; }
  .cw__tip { display: none; }
  .cw__panel { position: fixed; left: 10px; right: 10px; bottom: 82px; width: auto; height: min(560px, calc(100vh - 110px)); height: min(560px, calc(100dvh - 110px)); border-radius: 20px; }
  .cw__msg { max-width: 92%; }
}
@media (prefers-reduced-motion: reduce) {
  .cw__fab.is-idle::before, .cw__typing i, .cw__panel, .cw__msg, .cw__tip { animation: none; }
  .cw__body { scroll-behavior: auto; }
  .cw__fab, .cw__send { transition: none; }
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
            <a key={l.to} href={l.to} onClick={() => setOpen(false)}>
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

/* ---------------- HALAMAN ---------------- */
/* ============================================================
   GAMBAR: simpan semua file di  frontend/public/images/
   Tinggal ganti nama file di bawah ini sesuai gambarmu.
   ============================================================ */
const IMG = {
  hero: "/images/hero.jpg",            // foto besar di hero (orang main billiard)
  heroDrink: "/images/hero-drink.jpg", // foto kecil miring (minuman biru)
  menu1: "/images/menu-1.jpg",         // Coffee & good conversations
  menu2: "/images/menu-2.jpg",         // Better when shared
  menu3: "/images/menu-3.jpg",         // A plate of comfort
  booking: "/images/booking.jpg",      // panel "Your next shot"
  photobox: "/images/photobox.jpg",    // panel "Take a little memory home"
  gallery1: "/images/gallery-1.jpg",   // tampak depan cafe
  gallery2: "/images/gallery-2.jpg",   // suasana malam
  gallery3: "/images/gallery-3.jpg",   // minuman biru
};

/* Data sementara. Nanti bisa diganti hasil fetch dari API Express. */
const TABLES = [
  { id: 1, nama: "Meja 01", status: "terpakai", siang: "Rp30.000/jam", malam: "Rp35.000/jam" },
  { id: 2, nama: "Meja 02", status: "kosong", siang: "Rp20.000/jam", malam: "Rp25.000/jam" },
  { id: 3, nama: "Meja 03", status: "terpakai", siang: "Rp20.000/jam", malam: "Rp25.000/jam" },
];

const STATUS_LABEL = { kosong: "Kosong", terpakai: "Terpakai", antrean: "Antre" };

const FAVORITES = [
  { img: IMG.menu1, tag: "Coffee & non-coffee", title: "Coffee & good conversations", desc: "Kopi pilihan untuk menemani setiap obrolan." },
  { img: IMG.menu2, tag: "Snacks & to share", title: "Better when shared", desc: "Camilan renyah, teman ngobrol dan nambah skor." },
  { img: IMG.menu3, tag: "Food & comfort", title: "A plate of comfort", desc: "Menu mengenyangkan untuk sesi main panjang." },
];

const MARQUEE = [
  "Sip, socialize & stay a little longer",
  "Coffee meets society",
  "Your next favorite place",
];

/* ---------------- CHAT WIDGET (Asisten Tera) ----------------
   Tombol melayang di pojok kanan bawah. Jawaban masih berbasis kata kunci (data contoh).
   TODO: ganti fungsi jawab() dengan fetch ke API Express, contoh:
   fetch("http://localhost:5000/api/asisten", { method: "POST", ... }) */
const CW_GREETING = { from: "bot", text: "Halo! Saya bantu informasi Tera.\nMau lihat menu atau cek tarif billiard?" };
const CW_QUICK = ["Berapa tarif Meja 02?", "Jam buka Tera?", "Cara booking meja?", "Info stempel gratis"];
const MAPS_URL = "https://maps.google.com/?q=Tera+Cafe+Billiard+Magetan";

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
    return { text: "Tera Cafe & Billiard ada di Magetan, Jawa Timur. Buka setiap hari 10.00–24.00.", action: { label: "Lihat petunjuk arah", href: MAPS_URL, external: true } };
  if (/kritik|saran|keluh|komplain|masukan|lapor/.test(t))
    return { text: "Silakan tulis lewat formulir kritik & saran anonim. Masukanmu langsung dibaca owner, tanpa nama atau kontak.", action: { label: "Ke formulir saran", href: "/bantuan#saran" } };

  return { text: "Maaf, aku hanya bisa membantu seputar Tera: menu, tarif, booking, dan aturan billiard. Ada hal lain tentang Tera yang mau ditanyakan?" };
}

function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState(false);
  const [unread, setUnread] = useState(true);
  const [messages, setMessages] = useState([CW_GREETING]);
  const [teks, setTeks] = useState("");
  const [typing, setTyping] = useState(false);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const timer = useRef(null);

  /* balon ajakan muncul sebentar setelah halaman dibuka */
  useEffect(() => {
    const a = setTimeout(() => setTip(true), 2500);
    const b = setTimeout(() => setTip(false), 11000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  /* tombol Esc menutup chat */
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  /* fokus ke kolom ketik (hanya di layar besar, supaya keyboard HP tidak langsung muncul) */
  useEffect(() => {
    if (open && inputRef.current && window.matchMedia("(min-width: 721px)").matches) inputRef.current.focus();
  }, [open]);

  /* selalu scroll ke pesan terbaru */
  useEffect(() => {
    if (boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages, typing, open]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function toggle() {
    setOpen((o) => !o);
    setTip(false);
    setUnread(false);
  }

  function kirim(q) {
    const val = q.trim();
    if (!val || typing) return;
    setMessages((m) => [...m, { from: "me", text: val }]);
    setTeks("");
    setTyping(true);
    timer.current = setTimeout(() => {
      setMessages((m) => [...m, { from: "bot", ...jawab(val) }]);
      setTyping(false);
    }, 650);
  }

  return (
    <div className="cw">
      {open && (
        <section className="cw__panel" role="dialog" aria-label="Asisten Tera">
          <header className="cw__head">
            <span className="cw__avatar" aria-hidden="true">t</span>
            <div>
              <h2>Asisten Tera</h2>
              <p>Tanya menu, tarif, dan aturan billiard.</p>
            </div>
            <button type="button" className="cw__close" onClick={toggle} aria-label="Tutup chat">✕</button>
          </header>

          <div className="cw__body" ref={boxRef} aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`cw__msg cw__msg--${m.from}`}>
                <p>{m.text}</p>
                {m.action && (
                  <a
                    className="cw__action"
                    href={m.action.href}
                    {...(m.action.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  >
                    {m.action.label} ↗
                  </a>
                )}
              </div>
            ))}
            {typing && (
              <div className="cw__msg cw__msg--bot cw__typing" aria-label="Asisten sedang mengetik">
                <i /><i /><i />
              </div>
            )}
          </div>

          <div className="cw__foot">
            <div className="cw__chips">
              {CW_QUICK.map((q) => (
                <button key={q} type="button" onClick={() => kirim(q)} disabled={typing}>{q}</button>
              ))}
            </div>
            <form className="cw__form" onSubmit={(e) => { e.preventDefault(); kirim(teks); }}>
              <input
                ref={inputRef}
                type="text"
                placeholder="Tulis pertanyaan seputar Tera..."
                value={teks}
                onChange={(e) => setTeks(e.target.value)}
                aria-label="Pertanyaan untuk asisten"
              />
              <button type="submit" className="cw__send" disabled={!teks.trim() || typing} aria-label="Kirim">➤</button>
            </form>
            <p className="cw__hint">Asisten dibatasi pada informasi Tera.</p>
          </div>
        </section>
      )}

      {!open && tip && <span className="cw__tip">Tanya Asisten Tera 👋</span>}

      <button
        type="button"
        className={`cw__fab ${open ? "is-open" : "is-idle"}`}
        onClick={toggle}
        aria-label={open ? "Tutup chat Asisten Tera" : "Buka chat Asisten Tera"}
        aria-expanded={open}
      >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth="2.6" /></svg>
        )}
        {unread && !open && <i className="cw__dot" aria-hidden="true" />}
      </button>
    </div>
  );
}

function Home() {
  return (
    <>
    <style>{css}</style>
    <Navbar />
    <main>
      {/* ================= HERO ================= */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__text">
            <p className="eyebrow">Magetan's little escape</p>
            <h1>
              Good coffee.<br />
              Great company.<br />
              <em>A little more play.</em>
            </h1>
            <p className="hero__lead">
              Ngopi, main billiard, atau abadikan momen bersama. Cek ketersediaan 3 meja,
              buat booking, dan amankan giliranmu sebelum berangkat ke Tera.
            </p>
            <div className="hero__btns">
              <a href="/billiard" className="btn btn--orange">Cek meja billiard</a>
              <a href="/menu" className="btn btn--ghost">Lihat menu</a>
            </div>
            <p className="hero__meta">Coffee · Billiard · Photobox</p>
          </div>

          <div className="hero__visual">
            <div className="hero__photo">
              <img src={IMG.hero} alt="Suasana main billiard di Tera" />
            </div>
            <div className="hero__polaroid">
              <img src={IMG.heroDrink} alt="Minuman andalan Tera" />
            </div>
            <div className="sticker" aria-hidden="true">
              <span>Meet.<br />Play.<br />Repeat.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= MARQUEE ================= */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((t, i) => (
            <span key={i}>{t}<i>✦</i></span>
          ))}
        </div>
      </div>

      {/* ================= MEJA BILLIARD ================= */}
      <section className="section section--cream">
        <div className="container">
          <p className="eyebrow eyebrow--dark">Billiard · Cek sebelum datang</p>
          <h2>Giliran main, tanpa tebak-tebakan.</h2>
          <p className="section__sub">
            Pilih meja kosong untuk booking. Kalau semua penuh, masuk ke daftar tunggu.
          </p>

          <div className="tables">
            {TABLES.map((t) => (
              <article key={t.id} className="table-card">
                <header>
                  <h3>{t.nama}</h3>
                  <span className={`badge badge--${t.status}`}>{STATUS_LABEL[t.status]}</span>
                </header>
                <p>Siang <strong>{t.siang}</strong></p>
                <p>Malam <strong>{t.malam}</strong></p>
                <a
                  href="/billiard"
                  className={`btn ${t.status === "kosong" ? "btn--dark" : "btn--soft"} btn--block`}
                >
                  {t.status === "kosong" ? "Booking meja ini" : "Lihat status meja"}
                </a>
              </article>
            ))}
          </div>

          <div className="tables__foot">
            <small>Sesi pertama maksimal 90 menit. Perpanjangan di tempat.</small>
            <a href="/billiard" className="link">Lihat meja & daftar tunggu →</a>
          </div>
        </div>
      </section>

      {/* ================= TENTANG ================= */}
      <section className="section section--cream section--tight">
        <div className="container about">
          <h2 className="about__title">
            Bukan sekadar singgah.<br />Ini tempat untuk tinggal sedikit lebih lama.
          </h2>
          <div className="about__side">
            <p>
              Tera Cafe & Billiard di Magetan menghadirkan makanan, minuman, 3 meja billiard,
              dan photobox. Dari nongkrong sebentar sampai turnamen kecil antar teman.
            </p>
            <ul className="stats">
              <li><strong>3</strong> meja billiard, tarif siang & malam</li>
              <li><strong>1D</strong> stempel + gratis main 1 jam</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ================= MENU FAVORIT ================= */}
      <section className="section section--cream section--tight">
        <div className="container">
          <div className="section__head">
            <div>
              <p className="eyebrow eyebrow--dark">Made to make your day</p>
              <h2>Temukan rasa favoritmu.</h2>
              <p className="section__sub">Sesuaikan penyemangat, sepiring kebahagiaan. Selalu ada untuk hari ini.</p>
            </div>
            <a href="/menu" className="link">Lihat semua menu →</a>
          </div>

          <div className="cards">
            {FAVORITES.map((f) => (
              <a href="/menu" key={f.title} className="card">
                <div className="card__img">
                  <img src={f.img} alt={f.title} loading="lazy" />
                  <span className="card__tag">{f.tag}</span>
                </div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ================= NGOPI MAIN ABADIKAN ================= */}
      <section className="section section--green">
        <div className="container">
          <p className="eyebrow">More than a cafe</p>
          <h2 className="light">Ngopi. Main. Abadikan.</h2>
          <p className="section__sub light-sub">Satu tempat, banyak cara menikmati waktu.</p>

          <div className="trio">
            <div className="trio__text">
              <p className="eyebrow">Billiard</p>
              <h3>Your next shot starts here.</h3>
              <p>Ajak teman, pilih meja, dan nikmati permainanmu. Pemain baru atau jago, semua punya tempatnya.</p>
              <a href="/billiard" className="link link--light">Cek meja & booking →</a>
            </div>
            <div className="trio__img"><img src={IMG.booking} alt="Main billiard" loading="lazy" /></div>

            <div className="trio__text">
              <p className="eyebrow">Retro photobox</p>
              <h3>Take a little memory home.</h3>
              <p>Pilih pose, ambil fotonya, dan bawa pulang strip kenanganmu.</p>
              <a href="/bantuan" className="link link--light">Kenalan dengan photobox →</a>
            </div>
            <div className="trio__img"><img src={IMG.photobox} alt="Photobox Tera" loading="lazy" /></div>
          </div>
        </div>
      </section>

      {/* ================= GALERI ================= */}
      <section className="section section--cream">
        <div className="container">
          <div className="section__head">
            <div>
              <p className="eyebrow eyebrow--dark">Little moments, big memories</p>
              <h2>Life lately, at Tera.</h2>
            </div>
            <a className="link" href="https://instagram.com/tera.cafebilliard" target="_blank" rel="noreferrer">
              Ikuti cerita kami<br />@tera.cafebilliard
            </a>
          </div>

          <div className="gallery">
            <figure><img src={IMG.gallery1} alt="Tampak depan Tera" loading="lazy" /><figcaption>Your neighborhood escape.</figcaption></figure>
            <figure><img src={IMG.gallery2} alt="Suasana malam" loading="lazy" /><figcaption>Good company. Great nights.</figcaption></figure>
            <figure><img src={IMG.gallery3} alt="Minuman biru" loading="lazy" /><figcaption>A little color in your day.</figcaption></figure>
          </div>
        </div>
      </section>

      {/* ================= MASUKAN ================= */}
      <section className="feedback">
        <div className="container feedback__inner">
          <div>
            <p className="eyebrow eyebrow--dark">Tera mendengarkan</p>
            <h2>Punya cerita atau masukan?</h2>
            <p>Kirim kritik dan saran tanpa nama, nomor telepon, atau email.</p>
          </div>
          <a href="/bantuan" className="btn btn--dark">Tulis saran anonim →</a>
        </div>
      </section>

      {/* ================= CTA AKHIR ================= */}
      <section className="cta">
        <div className="container cta__grid">
          <div>
            <p className="eyebrow eyebrow--dark">See you at Tera</p>
            <h2>Meja favoritmu<br />sudah menunggu.</h2>
            <p>Bawa partnermu. Ajak orang-orang favoritmu.</p>
          </div>
          <div className="cta__info">
            <p className="eyebrow eyebrow--dark">Temukan kami</p>
            <h3>Tera Cafe & Billiard</h3>
            <p>Jl. Jalan Agung Suprapto<br />Magetan, Jawa Timur</p>
            <p><small>Buka setiap hari · 10.00 – 24.00</small></p>
            <a
              className="btn btn--dark btn--block"
              href="https://maps.google.com/?q=Tera+Cafe+Billiard+Magetan"
              target="_blank"
              rel="noreferrer"
            >
              Lihat petunjuk arah ↗
            </a>
          </div>
        </div>
      </section>
    </main>
    <Footer />
    <ChatWidget />
    </>
  );
}

export default Home;