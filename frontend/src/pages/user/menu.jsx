import { useState, useEffect } from "react";
import { getMenu } from "../../services/api";

/* ============================================================
   HALAMAN MENU TERA — satu file (struktur + CSS + JS)
   Simpan di: src/pages/user/menu.jsx

   FOTO: simpan semua di  frontend/public/images/menu/
   Daftar nama file (harus persis, huruf kecil):
     menu-hero.jpg          -> foto kecil di kanan banner atas
     coffee-espresso.jpg    -> foto Espresso based
     coffee-iced.jpg        -> foto Iced coffee
     poster-signature.jpg   -> poster Signature Beverages
     tea-based.jpg          -> foto Tea based
     matcha-moment.jpg      -> foto Matcha (tinggi / potret)
     poster-makanan.jpg     -> poster Makanan
     poster-snacks.jpg      -> poster Snacks
     poster-indomie.jpg     -> poster Indomie Series
   Foto yang belum ada tidak merusak tampilan (area kosong saja).
   ============================================================ */

const IMG = {
  hero: "/images/menu/menu-hero.jpg",
  espresso: "/images/menu/coffee-espresso.jpg",
  iced: "/images/menu/coffee-iced.jpg",
  signature: "/images/menu/poster-signature.jpg",
  tea: "/images/menu/tea-based.jpg",
  matcha: "/images/menu/matcha-moment.jpg",
  makanan: "/images/menu/poster-makanan.jpg",
  snacks: "/images/menu/poster-snacks.jpg",
  indomie: "/images/menu/poster-indomie.jpg",
};

/* Tampilkan strip kecil di bawah navbar (seperti di Figma)? */
const SHOW_STRIP = true;

/* ---------------- CSS ---------------- */
const css = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=DM+Sans:wght@400;500;700&display=swap");

:root {
  --green: #10302a;
  --green-deep: #0f241e;
  --green-mid: #173a31;
  --orange: #ee7a42;
  --orange-dark: #b9552a;
  --gold: #e3b98a;
  --cream: #f6f1e7;
  --paper: #fffcf5;
  --mint: #e1eadd;
  --aqua: #3cc4df;
  --ink: #17221f;
  --muted: #5d6b66;
  --line: #ddd3bd;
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
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

h1, h2, h3 { font-family: var(--serif); font-weight: 500; line-height: 1.08; }
h2 { font-size: clamp(2rem, 4.5vw, 3rem); }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 22px; border-radius: 10px; font-weight: 700; font-size: .92rem; border: 2px solid transparent; transition: transform .2s, background .2s, color .2s; cursor: pointer; }
.btn:hover { transform: translateY(-2px); }
.btn--orange { background: var(--orange); color: #fff; }
.btn--orange:hover { background: #d9622b; }

/* ---------- Navbar ---------- */
.nav { position: sticky; top: 0; z-index: 50; background: rgba(16,48,42,.96); backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255,255,255,.08); }
.nav__inner { display: flex; align-items: center; justify-content: space-between; height: 72px; gap: 20px; }
.logo { font-family: var(--serif); font-size: 2.1rem; font-weight: 600; color: var(--orange); line-height: .9; display: flex; flex-direction: column; }
.logo small { font-family: var(--sans); font-size: .5rem; letter-spacing: .2em; text-transform: uppercase; color: #cfd9d3; margin-top: 4px; }
.nav__links { display: flex; align-items: center; gap: 34px; color: #e9efe9; font-size: .92rem; }
.nav__links a:not(.btn):hover { color: var(--orange); }
.nav__links a.is-active:not(.btn) { color: var(--orange); }
.nav__cta--m { display: none; }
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

/* ---------- MENU PAGE ---------- */
.menu { background: var(--cream); padding-bottom: 70px; }

.strip { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 16px 0; font-size: .76rem; color: var(--muted); }
.strip span:last-child { font-size: .68rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--green); }

/* banner */
.mhero { display: grid; grid-template-columns: 1fr minmax(220px, 290px); gap: 28px; align-items: center; background: var(--green); border-radius: 26px; padding: 26px 26px 26px 44px; margin-top: 8px; }
.eyebrow { font-size: .68rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--orange-dark); }
.mhero .eyebrow { color: var(--gold); }
.mhero h1 { color: #fff; font-size: clamp(2.3rem, 4.6vw, 3.7rem); margin: 18px 0 14px; letter-spacing: -.005em; }
.mhero p { color: #dfe9e3; font-size: .95rem; max-width: 62ch; }
.mhero__img { aspect-ratio: 3 / 2; border-radius: 16px; overflow: hidden; background: linear-gradient(150deg, #24574b, #173a31); }
.mhero__img img { width: 100%; height: 100%; object-fit: cover; }

/* kategori */
.catwrap { position: sticky; top: 72px; z-index: 40; padding: 14px 0 10px; background: linear-gradient(var(--cream) 75%, rgba(246,241,231,0)); }
.catbar { display: flex; background: var(--mint); border-radius: 16px; padding: 6px; overflow-x: auto; scrollbar-width: none; }
.catbar::-webkit-scrollbar { display: none; }
.catbar a { flex: 1; white-space: nowrap; text-align: center; color: var(--green); font-size: .86rem; font-weight: 500; padding: 14px 16px; border-radius: 12px; position: relative; transition: background .2s, color .2s; }
.catbar a + a::before { content: ""; position: absolute; left: 0; top: 24%; bottom: 24%; width: 1px; background: #c5d1c0; }
.catbar a i { font-style: normal; font-weight: 700; margin-right: 6px; color: var(--orange-dark); }
.catbar a:hover { background: var(--green); color: #fff; }
.catbar a:hover i, .catbar a:hover::before, .catbar a:hover + a::before { color: var(--gold); background: transparent; }

/* judul bagian */
.msec { padding-top: 56px; scroll-margin-top: 150px; }
.msec__head { position: relative; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 14px; margin-bottom: 26px; border-bottom: 1px solid var(--line); }
.msec__head::after { content: ""; position: absolute; left: 0; bottom: -1px; width: 54px; height: 2px; background: var(--orange); }
.msec__head h2 { color: var(--green); margin-top: 8px; }
.pill { flex: none; background: var(--mint); color: var(--green); font-size: .74rem; font-weight: 700; padding: 8px 24px; border-radius: 99px; margin-bottom: 6px; }

/* daftar harga */
.plist li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px solid #e4dbc7; font-size: .9rem; }
.plist span { color: #2c3b36; }
.plist b { font-weight: 700; color: var(--green); font-variant-numeric: tabular-nums; }
.mcol h3 { font-family: var(--sans); font-weight: 700; font-size: 1.15rem; letter-spacing: -.01em; color: var(--green); margin: 18px 0 8px; }
.mcol__img { aspect-ratio: 16 / 7.4; border-radius: 16px; overflow: hidden; background: #dcd2bc; }
.mcol__img img { width: 100%; height: 100%; object-fit: cover; }

/* coffee */
.coffee { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; align-items: start; }
.sidecard { align-self: stretch; background: var(--mint); border-radius: 18px; padding: 24px 24px 28px; }
.sidecard .eyebrow { display: block; }
.sidecard h3 { font-family: var(--sans); font-weight: 700; font-size: 1.2rem; letter-spacing: -.01em; color: var(--green); margin: 14px 0 10px; }
.sidecard .plist li { border-bottom-color: #cdd8c8; }
.sidecard hr { border: 0; border-top: 1px solid #c5d1c0; margin: 22px 0 6px; }
.sidecard p { font-size: .84rem; color: var(--muted); }

/* signature */
.sig { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 36px; background: var(--green-mid); border-radius: 26px; padding: 20px 20px 20px 52px; margin-top: 56px; scroll-margin-top: 150px; }
.sig__txt { display: flex; flex-direction: column; padding: 34px 0 30px; }
.sig__eyebrow { display: flex; align-items: center; gap: 12px; color: var(--gold); }
.sig__eyebrow::before { content: ""; width: 26px; height: 2px; background: var(--gold); }
.sig h2 { font-size: clamp(3rem, 6.2vw, 5rem); line-height: 1; color: #fff; margin: 40px 0 22px; }
.sig__lead { color: #dbe6e0; max-width: 34ch; }
.sig__meta { margin-top: auto; padding-top: 22px; border-top: 1px solid rgba(255,255,255,.14); }
.sig__meta span { display: block; font-size: .64rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--gold); }
.sig__meta b { display: block; margin-top: 4px; color: #fff; font-size: 1.02rem; }
.sig__poster { aspect-ratio: 5 / 6.9; background: #fff; border-radius: 18px; overflow: hidden; }
.sig__poster img { width: 100%; height: 100%; object-fit: contain; }

/* tea */
.tea { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .74fr) minmax(0, 1.25fr); gap: 24px; align-items: start; }
.tea__big { position: relative; align-self: stretch; min-height: 340px; border-radius: 18px; overflow: hidden; background: #4f8a2b; }
.tea__big img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.tea__big span { position: absolute; left: 14px; right: 14px; bottom: 14px; background: rgba(15,36,30,.92); color: #fff; font-family: var(--serif); font-size: 1.35rem; padding: 10px 16px; border-radius: 10px; }
.tea .mcol:last-child h3 { margin-top: 0; }

/* papan menu (makanan, snacks, indomie) */
.board { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.95fr); gap: 26px; align-items: stretch; }
.board__poster { background: #fff; border-radius: 18px; overflow: hidden; border: 1px solid #e6dfcd; align-self: start; position: sticky; top: 160px; min-height: 220px; }
.board__poster--dark { background: #0b0b0b; border-color: #0b0b0b; }
.board__poster img { display: block; width: 100%; height: auto; }
.board__list { background: var(--paper); border: 1px solid #e6dfcd; border-radius: 18px; padding: 22px 28px; display: flex; flex-direction: column; }
.board__row { display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 10px 0; border-bottom: 1px solid #e9e0cc; }
.board__row:last-child { border-bottom: 0; }
.board__row--head { padding-top: 0; font-size: .62rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--orange-dark); }
.board__row--item { flex: 1; font-size: .95rem; }
.board__row--item span { font-weight: 700; color: var(--green); }
.board__row--item b { font-weight: 700; color: var(--green); font-variant-numeric: tabular-nums; }
.board__row--item small { font-size: .66rem; font-weight: 700; color: var(--muted); letter-spacing: .08em; margin-right: 16px; }
.board__name { display: flex; align-items: center; }

/* add-on */
.addbar { margin-top: 56px; background: var(--green-deep); color: #fff; border-radius: 22px; padding: 28px 32px; display: grid; grid-template-columns: auto 1fr 1fr; gap: 18px; align-items: center; }
.addbar .eyebrow { color: var(--gold); display: block; }
.addbar h3 { font-size: 2.1rem; margin-top: 6px; color: #fff; min-width: 190px; }
.addbar li { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #1f4036; border-radius: 14px; padding: 18px 20px; font-size: .9rem; color: #e6eee9; }
.addbar li b { background: var(--cream); color: var(--green); font-size: .78rem; padding: 6px 14px; border-radius: 99px; white-space: nowrap; }
.addbar ul { display: contents; }

.note { margin-top: 20px; background: var(--mint); border-radius: 14px; padding: 18px 22px; font-size: .82rem; color: var(--muted); }
.note strong { display: block; color: var(--green); margin-bottom: 6px; }

/* ---------- RESPONSIVE ---------- */
@media (max-width: 1000px) {
  .coffee { grid-template-columns: 1fr 1fr; }
  .coffee .sidecard { grid-column: 1 / -1; }
  .tea { grid-template-columns: 1fr 1fr; }
  .tea__big { grid-row: 1; grid-column: 1 / -1; min-height: 0; aspect-ratio: 16 / 8; }
  .tea .mcol:last-child { grid-column: 1 / -1; }
  .tea .mcol:last-child h3 { margin-top: 18px; }
  .board { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); }
  .addbar { grid-template-columns: 1fr 1fr; }
  .addbar > div { grid-column: 1 / -1; }
  .sig { padding-left: 36px; gap: 24px; }
}
@media (max-width: 720px) {
  .nav__links a:last-child { border-bottom: 0; }
  .nav__burger { display: flex; }
  .nav__cta--d { display: none; }
  .nav__cta--m { display: inline-flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta--m { margin-top: 14px; }

  .strip { flex-direction: column; gap: 4px; padding: 12px 0; }
  .mhero { grid-template-columns: 1fr; padding: 26px 20px 20px; gap: 20px; border-radius: 22px; }
  .mhero h1 { margin: 14px 0 10px; }
  .mhero__img { aspect-ratio: 16 / 9; }

  .catbar a { flex: none; }
  .msec { padding-top: 44px; }
  .msec__head { align-items: flex-start; flex-direction: column; gap: 10px; }
  .pill { margin-bottom: 0; }

  .coffee, .tea { grid-template-columns: 1fr; }
  .mcol__img { aspect-ratio: 16 / 8; }

  .sig { grid-template-columns: 1fr; padding: 24px 18px 18px; gap: 20px; border-radius: 22px; }
  .sig__txt { padding: 8px 4px 0; }
  .sig h2 { margin: 24px 0 14px; }
  .sig__meta { margin-top: 26px; }
  .sig__poster { max-width: 420px; width: 100%; margin-inline: auto; }

  .board { grid-template-columns: 1fr; gap: 14px; }
  .board__poster { position: static; max-width: 420px; width: 100%; margin-inline: auto; }
  .board__list { padding: 18px 18px; }

  .addbar { grid-template-columns: 1fr; padding: 24px 20px; }
  .addbar h3 { min-width: 0; }
  .footer__grid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .catbar a, .btn { transition: none; }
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
        </nav>

        <button className="nav__burger" aria-label="Buka menu" aria-expanded={open} onClick={() => setOpen(!open)}>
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

/* ---------------- DATA MENU ----------------
   Ganti nama / harga di bawah sesuai menu asli Tera. */
const rp = (n) => n.toLocaleString("id-ID");

const ESPRESSO = [["Americano", 18000], ["Cappuccino", 18000], ["Cafe Latte", 18000], ["Macchiato", 18000], ["Dirty Latte", 25000], ["Magic", 25000], ["Split Shot", 25000]];
const ICED = [["Kopi Susu Caramel", 18000], ["Kopi Susu Almond", 18000], ["Kopi Susu Hazelnut", 18000], ["Kopi Susu Rum", 18000], ["Kopi Susu Butterscotch", 18000], ["Kopi Susu Aren", 18000], ["Kopi Susu Bubblegum", 19000], ["Kopi Susu Choco Cookies", 19000], ["Kopi Susu Matcha", 20000], ["Kopi Susu Salted Caramel", 20000]];
const ADDON = [["Extra Shot", 4000], ["Oat Milk", 5000], ["Air Mineral", 8000]];

const SIGNATURE = ["Fizzy Sunset", "Bloom in Berry", "Summer Groove", "Filling Blue", "Gumdrood White", "Breeze White", "Creamy Violet", "Kelly Pink Lady"];
const SIGNATURE_RANGE = "Rp20.000–Rp22.000";

const TEA = [["Black Tea", 15000], ["Bubblegum Tea", 15000], ["Rose Tea", 15000], ["Mint Tea", 15000], ["Lychee Tea", 15000]];
const MILK = [["Red Velvet", 18000], ["Taro", 18000], ["Iced Matcha", 19000], ["Coklat", 19000], ["Coklat Candy", 20000], ["Coklat Berry", 20000], ["Coklat Cheesecake", 20000], ["Matcha Cheesecake", 20000], ["Matcha Coffee", 20000], ["Matcha Oat Latte", 24000]];

const FOOD = [["Nasi Goreng", 19000], ["Nasi Goreng Katsu", 28000], ["Chicken Katsu Curry", 21000], ["Classic Cheese Burger", 24000], ["Nasi Ayam Goreng Garlic", 21000], ["Kwetiau Goreng", 19000], ["Nashville Hot Wings", 19000], ["Crispy Chicken Skin", 19000], ["Cordon Bleu", 28000], ["Ricebowl Spicy Chicken", 20000], ["Ricebowl Beef", 25000], ["Smoothies Bowl", 23000], ["Chicken Salad", 18000], ["Creamy Yogurt Fruits Salad", 23000]];
const SNACKS = [["Corn Ribs", 16000], ["Sweet Potato", 15000], ["Onion Rings", 16000], ["Chicken Wings", 19000], ["Potato Chips", 15000], ["Nachos Cheese Bolognaise", 16000], ["Tempe Mendoan", 15000], ["Mix Platter", 23000]];
const INDOMIE = [["Tori Kara", 25000], ["Ayam Bawang", 20000], ["Tori Miso", 25000], ["Spicy Rameyon", 25000]];

const ADDON_FOOD = [["Spicy / Tomato / Blackpaper", 4000], ["Telur", 5000]];

const CATS = [
  { id: "coffee", no: "01", label: "Coffee & espresso" },
  { id: "signature", no: "02", label: "Signature" },
  { id: "tea", no: "03", label: "Tea, milk & matcha" },
  { id: "food", no: "04", label: "Makanan" },
  { id: "snacks", no: "05", label: "Snacks" },
  { id: "indomie", no: "06", label: "Indomie Series" },
];

/* ---------------- HARGA & STOK LIVE ----------------
   Daftar di atas adalah tampilan dasar (sesuai poster). Bila back-end tersedia, harga dan status
   "Habis" diambil dari GET /menu (diubah owner di Kelola menu), dicocokkan lewat nama item. */
function useLiveMenu() {
  const [byName, setByName] = useState(null);
  useEffect(() => {
    let batal = false;
    getMenu().then((g) => {
      if (batal) return;
      const m = {};
      Object.values(g || {}).forEach((subs) => Object.values(subs).forEach((items) => items.forEach((i) => { m[i.nama.toLowerCase()] = i; })));
      setByName(m);
    }).catch(() => { /* back-end belum tersedia: tetap pakai harga dasar */ });
    return () => { batal = true; };
  }, []);
  return (items) => items.map(([nama, harga]) => {
    const live = byName && byName[nama.toLowerCase()];
    return live ? [nama, live.harga, live.tersedia] : [nama, harga, true];
  });
}

/* ---------------- KOMPONEN KECIL ---------------- */
function hideBroken(e) {
  e.currentTarget.style.visibility = "hidden";
}

function PriceList({ items }) {
  return (
    <ul className="plist">
      {items.map(([nama, harga, ada = true]) => (
        <li key={nama} style={ada ? undefined : { opacity: 0.55 }}>
          <span>{nama}{!ada && <em style={{ marginLeft: 8, fontSize: ".72rem", fontStyle: "normal", fontWeight: 700, color: "#963c34" }}>Habis</em>}</span>
          <b>{rp(harga)}</b>
        </li>
      ))}
    </ul>
  );
}

function SectionHead({ eyebrow, title, pill }) {
  return (
    <div className="msec__head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {pill && <span className="pill">{pill}</span>}
    </div>
  );
}

/* poster di kiri + daftar harga di kanan */
function Board({ poster, alt, items, dark, numbered }) {
  return (
    <div className="board">
      <div className={`board__poster ${dark ? "board__poster--dark" : ""}`}>
        <img src={poster} alt={alt} loading="lazy" onError={hideBroken} />
      </div>
      <div className="board__list">
        <div className="board__row board__row--head">
          <span>Pilihan menu</span>
          <span>Harga (Rp)</span>
        </div>
        {items.map(([nama, harga, ada = true], i) => (
          <div key={nama} className="board__row board__row--item" style={ada ? undefined : { opacity: 0.55 }}>
            <div className="board__name">
              {numbered && <small>{String(i + 1).padStart(2, "0")}</small>}
              <span>{nama}{!ada && <em style={{ marginLeft: 8, fontSize: ".72rem", fontStyle: "normal", fontWeight: 700, color: "#963c34" }}>Habis</em>}</span>
            </div>
            <b>{rp(harga)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- HALAMAN MENU ---------------- */
function Menu() {
  const live = useLiveMenu();
  return (
    <>
      <style>{css}</style>
      <Navbar />

      <main className="menu">
        {SHOW_STRIP && (
          <div className="container strip">
            <span>© {new Date().getFullYear()} Tera Cafe & Billiard • Magetan</span>
            <span>• Daftar menu katalog Tera</span>
          </div>
        )}

        {/* ===== Banner ===== */}
        <div className="container">
          <section className="mhero">
            <div>
              <p className="eyebrow">Menu Tera / Coffee, bites &amp; comfort</p>
              <h1>Selalu ada rasa untuk ceritamu.</h1>
              <p>Lihat pilihan makanan dan minuman sebelum datang. Pemesanan dan pembayaran dilakukan di kasir.</p>
            </div>
            <div className="mhero__img"><img src={IMG.hero} alt="Minuman Tera" onError={hideBroken} /></div>
          </section>
        </div>

        {/* ===== Kategori (menempel saat scroll) ===== */}
        <div className="catwrap">
          <nav className="container catbar" aria-label="Kategori menu">
            {CATS.map((c) => (
              <a key={c.id} href={`#${c.id}`}>
                <i>{c.no}</i>{c.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="container">
          {/* ===== 01 COFFEE ===== */}
          <section id="coffee" className="msec">
            <SectionHead eyebrow="01 / Coffee, your way" title="Coffee & espresso" />
            <div className="coffee">
              <div className="mcol">
                <div className="mcol__img"><img src={IMG.espresso} alt="Espresso based" onError={hideBroken} /></div>
                <h3>Espresso based</h3>
                <PriceList items={live(ESPRESSO)} />
              </div>
              <div className="mcol">
                <div className="mcol__img"><img src={IMG.iced} alt="Iced coffee" onError={hideBroken} /></div>
                <h3>Iced coffee</h3>
                <PriceList items={live(ICED)} />
              </div>
              <aside className="sidecard">
                <span className="eyebrow">Pelengkap minuman</span>
                <h3>Add-on & lainnya</h3>
                <PriceList items={live(ADDON)} />
                <hr />
                <h3>Manual brew</h3>
                <p>V60 &amp; Tubruk.<br />Tanyakan biji kopi yang tersedia hari ini ke barista.</p>
              </aside>
            </div>
          </section>

          {/* ===== 02 SIGNATURE ===== */}
          <section id="signature" className="sig">
            <div className="sig__txt">
              <p className="eyebrow sig__eyebrow">02 / Colorful sips</p>
              <h2>Signature<br />Beverages</h2>
              <p className="sig__lead">Dari citrus yang segar sampai racikan creamy.</p>
              <div className="sig__meta">
                <span>{SIGNATURE.length} pilihan</span>
                <b>{SIGNATURE_RANGE}</b>
              </div>
            </div>
            <div className="sig__poster">
              <img src={IMG.signature} alt={`Poster Signature Beverages: ${SIGNATURE.join(", ")}`} loading="lazy" onError={hideBroken} />
            </div>
          </section>

          {/* ===== 03 TEA ===== */}
          <section id="tea" className="msec">
            <SectionHead eyebrow="03 / Something for every mood" title="Tea, milk & matcha" />
            <div className="tea">
              <div className="mcol">
                <div className="mcol__img"><img src={IMG.tea} alt="Tea based" onError={hideBroken} /></div>
                <h3>Tea based</h3>
                <PriceList items={live(TEA)} />
              </div>
              <div className="tea__big">
                <img src={IMG.matcha} alt="Matcha moment" loading="lazy" onError={hideBroken} />
                <span>Matcha moment.</span>
              </div>
              <div className="mcol">
                <h3>Milk &amp; matcha</h3>
                <PriceList items={live(MILK)} />
              </div>
            </div>
          </section>

          {/* ===== 04 MAKANAN ===== */}
          <section id="food" className="msec">
            <SectionHead eyebrow="04 / Comfort on every plate" title="Food & sharing" pill="Makanan" />
            <Board poster={IMG.makanan} alt="Poster menu makanan Tera" items={live(FOOD)} />
          </section>

          {/* ===== 05 SNACKS ===== */}
          <section id="snacks" className="msec">
            <SectionHead eyebrow="05 / Made to share" title="Snacks" pill="Snacks" />
            <Board poster={IMG.snacks} alt="Poster menu snacks Tera" items={live(SNACKS)} />
          </section>

          {/* ===== 06 INDOMIE ===== */}
          <section id="indomie" className="msec">
            <SectionHead eyebrow="06 / Menu baru" title="Indomie Series" pill="Mi instan" />
            <Board poster={IMG.indomie} alt="Poster Indomie Series Tera" items={live(INDOMIE)} dark numbered />
          </section>

          {/* ===== Add-on makanan ===== */}
          <section className="addbar">
            <div>
              <span className="eyebrow">Pelengkap</span>
              <h3>Add-on makanan</h3>
            </div>
            <ul>
              {live(ADDON_FOOD).map(([nama, harga]) => (
                <li key={nama}>
                  <span>{nama}</span>
                  <b>Rp{rp(harga)}</b>
                </li>
              ))}
            </ul>
          </section>

          <div className="note">
            <strong>Harga dalam Rupiah • Katalog menu Tera</strong>
            <p>Konfirmasi ketersediaan dan harga terbaru kepada staf. Tidak tersedia checkout makanan/minuman online.</p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Menu;