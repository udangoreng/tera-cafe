import { useState } from "react";

/* ============================================================
   HALAMAN MENU TERA — satu file (struktur + CSS + JS)
   FOTO: simpan di  frontend/public/images/menu/
   Nama file = nama menu huruf kecil, spasi jadi tanda "-" (daftar ada di data di bawah)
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

/* ---------- MENU PAGE ---------- */
.menu { background: var(--cream); padding-bottom: 70px; }
.menu h1 { color: var(--green); }
.mhead { padding: 64px 0 36px; }
.mhead__sub { color: var(--muted); max-width: 52ch; margin-top: 16px; }

.catwrap { position: sticky; top: 72px; z-index: 40; padding: 10px 0; background: linear-gradient(var(--cream) 70%, rgba(244,239,230,0)); }
.catbar { display: flex; gap: 4px; background: var(--green); border-radius: 14px; padding: 6px; overflow-x: auto; scrollbar-width: none; }
.catbar::-webkit-scrollbar { display: none; }
.catbar a { flex: 1; white-space: nowrap; text-align: center; color: #dbe5df; font-size: .85rem; font-weight: 500; padding: 12px 18px; border-radius: 10px; transition: background .2s, color .2s; }
.catbar a i { font-style: normal; color: var(--orange); font-weight: 700; margin-right: 6px; }
.catbar a:hover { background: var(--orange); color: #fff; }
.catbar a:hover i { color: #fff; }

.msec { padding-top: 64px; scroll-margin-top: 120px; }
.msec__head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; border-bottom: 1px solid #d9ceb8; padding-bottom: 14px; margin-bottom: 26px; }
.msec__head h2 { color: var(--green); }
.msec__tag { font-family: var(--serif); font-style: italic; color: var(--muted); font-size: 1.1rem; }

/* daftar harga */
.plist li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-bottom: 1px dashed #d3c8b1; font-size: .92rem; }
.plist b { font-weight: 700; color: var(--green); font-variant-numeric: tabular-nums; }
.plist li:hover span { color: var(--orange-dark); }
.mcol h3 { color: var(--green); font-size: 1.6rem; margin: 18px 0 8px; }
.mcol__img { aspect-ratio: 16/11; border-radius: 16px; overflow: hidden; background: #dcd2bc; }
.mcol__img img { width: 100%; height: 100%; object-fit: cover; }
.coffee, .tea { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; align-items: start; }
.brew { margin-top: 20px; background: var(--mint); border-radius: 12px; padding: 16px 18px; }
.brew h4 { font-family: var(--serif); font-size: 1.3rem; color: var(--green); }
.brew p { font-size: .85rem; color: var(--muted); }

.tea { grid-template-columns: 1fr 1.1fr 1fr; }
.tea__big { position: relative; align-self: stretch; min-height: 380px; border-radius: 18px; overflow: hidden; background: #3d6b3a; }
.tea__big img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.tea__big span { position: absolute; left: 18px; bottom: 16px; font-family: var(--serif); font-style: italic; font-size: 1.5rem; color: #fff; text-shadow: 0 2px 10px rgba(0,0,0,.4); }

/* kartu menu */
.igrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; }
.icard { background: #fff; border-radius: 16px; overflow: hidden; border: 1px solid #e6dcc8; display: flex; flex-direction: column; transition: transform .25s, box-shadow .25s; }
.icard:hover { transform: translateY(-4px); box-shadow: 0 16px 30px rgba(16,48,42,.12); }
.icard__img { aspect-ratio: 4/3; background: #e8dfcb; overflow: hidden; }
.icard__img--tall { aspect-ratio: 4/4.4; background: #f3ece0; }
.icard__img img { width: 100%; height: 100%; object-fit: cover; transition: transform .5s; }
.icard:hover .icard__img img { transform: scale(1.06); }
.icard__body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 14px; flex: 1; justify-content: space-between; }
.icard h3 { font-family: var(--sans); font-size: .95rem; font-weight: 700; line-height: 1.3; color: var(--ink); }
.icard p { align-self: flex-end; font-weight: 700; color: var(--orange-dark); font-variant-numeric: tabular-nums; }

.addbar { margin-top: 70px; background: var(--green); color: #fff; border-radius: 16px; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.addbar p { color: #cfdad4; font-size: .92rem; }
.note { margin-top: 18px; background: var(--mint); border-radius: 14px; padding: 18px 22px; font-size: .85rem; color: var(--muted); }
.note strong { color: var(--green); }

.nav__links a.is-active:not(.btn) { color: var(--orange); }

@media (max-width: 1000px) {
  .igrid { grid-template-columns: repeat(3, 1fr); }
  .coffee { grid-template-columns: 1fr 1fr; }
  .coffee .mcol:last-child { grid-column: 1 / -1; }
  .tea { grid-template-columns: 1fr 1fr; }
  .tea__big { grid-row: 1; grid-column: 1 / -1; min-height: 260px; }
}
@media (max-width: 720px) {
  .nav__burger { display: flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta { margin-top: 14px; }
  .mhead { padding: 40px 0 24px; }
  .msec { padding-top: 48px; }
  .igrid { grid-template-columns: 1fr 1fr; gap: 12px; }
  .icard__body { padding: 10px 12px 12px; }
  .icard h3 { font-size: .85rem; }
  .coffee, .tea { grid-template-columns: 1fr; }
  .msec__head { flex-direction: column; align-items: flex-start; }
  .footer__grid { grid-template-columns: 1fr; }
  .catbar a { flex: none; }
}
@media (prefers-reduced-motion: reduce) {
  .icard, .icard__img img { transition: none; }
  html { scroll-behavior: auto; }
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

/* ---------------- DATA MENU ---------------- */
/* Foto otomatis dicari di  public/images/menu/<nama-menu>.jpg
   contoh: "Fizzy Sunset" -> /images/menu/fizzy-sunset.jpg
   Ganti nama/harga di bawah sesuai menu asli Tera. */
const slug = (s) => s.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const foto = (nama) => `/images/menu/${slug(nama)}.jpg`;
const rp = (n) => n.toLocaleString("id-ID");

const FEATURE = {
  espresso: "/images/menu/coffee-espresso.jpg",
  iced: "/images/menu/coffee-iced.jpg",
  addon: "/images/menu/coffee-addon.jpg",
  tea: "/images/menu/tea-based.jpg",
  matcha: "/images/menu/matcha-moment.jpg",
};

const ESPRESSO = [["Americano", 18000], ["Cappuccino", 18000], ["Cafe Latte", 18000], ["Macchiato", 18000], ["Dirty Latte", 25000], ["Magic", 25000], ["Spicy Latte", 23000]];
const ICED = [["Kopi Susu Caramel", 18000], ["Kopi Susu Almond", 18000], ["Kopi Susu Hazelnut", 18000], ["Kopi Susu Brown Sugar", 18000], ["Kopi Susu Aren", 18000], ["Kopi Susu Butterscotch", 20000], ["Kopi Susu Choco Hazelnut", 20000], ["Kopi Susu Salted Caramel", 20000]];
const ADDON = [["Extra Shot", 4000], ["Oat Milk", 5000], ["Air Mineral", 8000]];
const TEA = [["Black Tea", 10000], ["Bubblegum Tea", 15000], ["Rose Tea", 15000], ["Mint Tea", 15000], ["Lychee Tea", 15000]];
const MILK = [["Red Velvet", 18000], ["Taro", 18000], ["Iced Matcha", 18000], ["Coklat", 15000], ["Coklat Spicy", 20000], ["Coklat Story", 20000], ["Choco Cheesecake", 20000], ["Matcha Cheesecake", 20000], ["Matcha Coffee", 22000], ["Matcha Oat Latte", 24000]];

const SIGNATURE = [["Fizzy Sunset", 20000], ["Bloom in Berry", 21000], ["Summer Groove", 20000], ["Filling Blue", 20000], ["Gumdrood White", 22000], ["Breeze White", 22000], ["Creamy Violet", 20000], ["Kelly Pink Lady", 22000]];
const FOOD = [["Nasi Goreng", 19000], ["Nasi Goreng Katsu", 28000], ["Chicken Katsu Curry", 21000], ["Classic Cheese Burger", 24000], ["Nasi Ayam Goreng Garlic", 21000], ["Mie Goreng", 19000], ["Nashville Hot Wings", 19000], ["Crispy Chicken Skin", 15000], ["Cordon Bleu", 20000], ["Ricebowl Spicy Chicken", 20000], ["Ricebowl Beef", 20000], ["Smoothies Bowl", 23000], ["Chicken Salad", 18000], ["Creamy Yogurt Fruits Salad", 23000]];
const SNACKS = [["Corn Ribs", 15000], ["Sweet Potato", 15000], ["Onion Rings", 14000], ["Chicken Wings", 19000], ["Potato Chips", 15000], ["Nachos Cheese Bolognaise", 18000], ["Tempe Mendoan", 10000], ["Mix Platter", 23000]];

const CATS = [
  { id: "coffee", no: "01", label: "Coffee & espresso" },
  { id: "signature", no: "02", label: "Signature" },
  { id: "tea", no: "03", label: "Tea, milk & matcha" },
  { id: "food", no: "04", label: "Makanan" },
  { id: "snacks", no: "05", label: "Snacks" },
];

/* ---------------- KOMPONEN KECIL ---------------- */
function hideBroken(e) {
  e.currentTarget.style.visibility = "hidden";
}

function PriceList({ items }) {
  return (
    <ul className="plist">
      {items.map(([nama, harga]) => (
        <li key={nama}>
          <span>{nama}</span>
          <b>{rp(harga)}</b>
        </li>
      ))}
    </ul>
  );
}

function ItemGrid({ items, tall }) {
  return (
    <div className="igrid">
      {items.map(([nama, harga]) => (
        <article key={nama} className="icard">
          <div className={`icard__img ${tall ? "icard__img--tall" : ""}`}>
            <img src={foto(nama)} alt={nama} loading="lazy" onError={hideBroken} />
          </div>
          <div className="icard__body">
            <h3>{nama}</h3>
            <p>{rp(harga)}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function SectionHead({ no, eyebrow, title, tag }) {
  return (
    <div className="msec__head">
      <div>
        <p className="eyebrow eyebrow--dark">{no} · {eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {tag && <span className="msec__tag">{tag}</span>}
    </div>
  );
}

/* ---------------- HALAMAN MENU ---------------- */
function Menu() {
  return (
    <>
      <style>{css}</style>
      <Navbar />

      <main className="menu">
        {/* ===== Header ===== */}
        <section className="mhead">
          <div className="container">
            <p className="eyebrow eyebrow--dark">Menu Tera · Coffee, bites & comfort</p>
            <h1>Selalu ada rasa<br />untuk ceritamu.</h1>
            <p className="mhead__sub">
              Lihat pilihan makanan dan minuman di bawah. Pemesanan dan pembayaran dilakukan di kasir.
            </p>
          </div>
        </section>

        {/* ===== Kategori (menempel saat scroll) ===== */}
        <div className="catwrap">
          <nav className="container catbar" aria-label="Kategori menu">
            {CATS.map((c) => (
              <a key={c.id} href={`#${c.id}`}>
                <i>{c.no}</i> {c.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="container">
          {/* ===== 01 COFFEE ===== */}
          <section id="coffee" className="msec">
            <SectionHead no="01" eyebrow="Little pleasure" title="Coffee & espresso" />
            <div className="coffee">
              <div className="mcol">
                <div className="mcol__img"><img src={FEATURE.espresso} alt="Espresso based" onError={hideBroken} /></div>
                <h3>Espresso based</h3>
                <PriceList items={ESPRESSO} />
              </div>
              <div className="mcol">
                <div className="mcol__img"><img src={FEATURE.iced} alt="Iced coffee" onError={hideBroken} /></div>
                <h3>Iced coffee</h3>
                <PriceList items={ICED} />
              </div>
              <div className="mcol">
                <div className="mcol__img"><img src={FEATURE.addon} alt="Manual brew" onError={hideBroken} /></div>
                <h3>Add-on & lainnya</h3>
                <PriceList items={ADDON} />
                <div className="brew">
                  <h4>Manual brew</h4>
                  <p>V60 · Tubruk. Tanyakan biji kopi yang tersedia hari ini ke barista.</p>
                </div>
              </div>
            </div>
          </section>

          {/* ===== 02 SIGNATURE ===== */}
          <section id="signature" className="msec">
            <SectionHead no="02" eyebrow="Colorful sips" title="Signature & non-coffee" tag="Signature beverages" />
            <ItemGrid items={SIGNATURE} tall />
          </section>

          {/* ===== 03 TEA ===== */}
          <section id="tea" className="msec">
            <SectionHead no="03" eyebrow="Slow & sweet" title="Tea, milk & matcha" />
            <div className="tea">
              <div className="mcol">
                <div className="mcol__img"><img src={FEATURE.tea} alt="Tea based" onError={hideBroken} /></div>
                <h3>Tea based</h3>
                <PriceList items={TEA} />
              </div>
              <div className="tea__big">
                <img src={FEATURE.matcha} alt="Matcha moment" onError={hideBroken} />
                <span>Matcha moment</span>
              </div>
              <div className="mcol">
                <h3>Milk & matcha</h3>
                <PriceList items={MILK} />
              </div>
            </div>
          </section>

          {/* ===== 04 FOOD ===== */}
          <section id="food" className="msec">
            <SectionHead no="04" eyebrow="Comfort on a plate" title="Food & sharing" tag="Makanan" />
            <ItemGrid items={FOOD} />
          </section>

          {/* ===== 05 SNACKS ===== */}
          <section id="snacks" className="msec">
            <SectionHead no="05" eyebrow="Just a bite" title="Snacks" tag="Snacks" />
            <ItemGrid items={SNACKS} />
          </section>

          {/* ===== Add-on & catatan ===== */}
          <div className="addbar">
            <h3>Add-on makanan</h3>
            <p>Telur Rp4.000 · Keju Rp5.000 · Nasi Rp5.000 · Sambal gratis</p>
          </div>
          <div className="note">
            <strong>Harga dalam Rupiah.</strong>
            <p>Harga dan ketersediaan menu dapat berubah sewaktu-waktu. Pemesanan dan pembayaran dilakukan di kasir.</p>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Menu;