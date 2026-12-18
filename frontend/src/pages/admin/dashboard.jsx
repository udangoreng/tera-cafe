import { useState, useEffect, useMemo, useRef, Fragment } from "react";

/* ============================================================
   DASHBOARD ADMIN / OWNER TERA — satu file (struktur + CSS + JS)
   Alamat: /admin  (atau /admin/dashboard)
   Filter (periode, hari, meja, waktu) sudah berfungsi pada data contoh.
   GAMBAR opsional: public/images/admin/dashboard-banner.jpg
   Login admin belum dibuat: tombol "Keluar" masih TODO (lihat komentar).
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

/* ---------- ADMIN DASHBOARD ---------- */
body { background: var(--cream); }
h1, h2, h3 { font-family: var(--sans); font-weight: 700; letter-spacing: -.02em; }
.muted { color: var(--muted); font-size: .88rem; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 currentColor; } 70% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
@keyframes bob { 0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); } 50% { transform: translateY(-10px) rotate(var(--r, 0deg)); } }
@keyframes rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

.ball { position: absolute; width: var(--s); height: var(--s); border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle at 30% 28%, rgba(255,255,255,.55) 0, rgba(255,255,255,0) 32%), var(--c); box-shadow: inset -6px -8px 14px rgba(0,0,0,.35), 0 14px 24px rgba(0,0,0,.28); animation: bob 6s ease-in-out infinite; }
.ball b { width: 44%; height: 44%; border-radius: 50%; background: #fff; color: #111; display: grid; place-items: center; font-size: calc(var(--s) * .2); font-weight: 700; line-height: 1; }

/* nav admin */
.anav { position: sticky; top: 0; z-index: 50; background: rgba(16,48,42,.96); backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255,255,255,.08); }
.anav__in { display: flex; align-items: center; gap: 28px; height: 76px; }
.anav__label { font-size: .78rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #fff; }
.anav__right { margin-left: auto; display: flex; align-items: center; gap: 22px; }
.anav__site { font-size: .88rem; color: #dfe9e3; }
.anav__site:hover { color: var(--orange); }
.anav__out { font: inherit; font-weight: 700; font-size: .88rem; color: #fff; background: rgba(255,255,255,.1); border: 0; border-radius: 10px; padding: 12px 26px; cursor: pointer; transition: background .2s; }
.anav__out:hover { background: var(--orange); }

/* banner */
.ahero { position: relative; overflow: hidden; background: radial-gradient(700px 360px at 90% 0%, rgba(60,196,223,.2), transparent 60%), radial-gradient(500px 300px at 0% 100%, rgba(238,122,66,.16), transparent 60%), var(--green); border-radius: 0 0 40px 40px; padding: 48px 0 130px; }
.ahero__bg { position: absolute; inset: 0; }
.ahero__bg img { width: 100%; height: 100%; object-fit: cover; opacity: .22; mix-blend-mode: luminosity; }
.ahero__in { position: relative; z-index: 1; }
.ahero__top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
.ahero h1 { color: #fff; font-size: clamp(2.4rem, 6vw, 4rem); margin-top: 4px; }
.ahero__sub { color: #cbd8d1; margin-top: 12px; max-width: 48ch; }
.demo-pill { background: #fbe4d3; color: #8d3d14; font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; padding: 9px 18px; border-radius: 99px; }
.ball--h1 { right: 8%; bottom: 36px; --r: -8deg; }
.ball--h2 { right: 19%; bottom: 82px; animation-delay: -2.5s; }
.chips { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }
.chips li { background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.14); border-radius: 14px; padding: 12px 18px; display: flex; flex-direction: column; backdrop-filter: blur(6px); }
.chips span { font-size: .68rem; letter-spacing: .1em; text-transform: uppercase; color: #9fb5ab; }
.chips b { color: #fff; font-size: 1rem; }

.abody { position: relative; z-index: 2; margin-top: -80px; padding-bottom: 40px; }

/* filter */
.filters { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.fsel { background: #fff; border: 1px solid #e6dcc8; border-radius: 14px; padding: 12px 16px 8px; display: flex; flex-direction: column; box-shadow: 0 10px 26px rgba(16,48,42,.1); transition: border-color .2s; }
.fsel:focus-within { border-color: var(--orange); }
.fsel span { font-size: .66rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--orange-dark); }
.fsel select { appearance: none; border: 0; background: transparent; font: inherit; font-weight: 600; font-size: .95rem; color: var(--green); padding: 4px 22px 4px 0; width: 100%; cursor: pointer; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 2px center; }
.fsel select:focus { outline: none; }

/* kpi */
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-top: 18px; }
.kpi { position: relative; background: #fff; border: 1px solid #e6dcc8; border-radius: 18px; padding: 22px; overflow: hidden; animation: rise .6s both; }
.kpi:nth-child(2) { animation-delay: .07s; } .kpi:nth-child(3) { animation-delay: .14s; } .kpi:nth-child(4) { animation-delay: .21s; }
.kpi::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; background: var(--k, var(--green)); }
.kpi .ico { width: 26px; height: 26px; color: var(--k, var(--green)); margin-bottom: 10px; }
.kpi__label { font-size: .88rem; color: var(--muted); }
.kpi__num { font-size: clamp(1.9rem, 3.4vw, 2.5rem); font-weight: 700; letter-spacing: -.03em; color: var(--green); line-height: 1.15; margin: 4px 0; font-variant-numeric: tabular-nums; }
.kpi__sub { font-size: .8rem; color: var(--muted); margin-bottom: 10px; }
.kpi--main { background: var(--green); border-color: var(--green); --k: var(--orange); }
.kpi--main .kpi__label, .kpi--main .kpi__sub { color: #b9c9c1; }
.kpi--main .kpi__num { color: #fff; }
.kpi--aqua { --k: #1fa8c4; } .kpi--orange { --k: var(--orange); } .kpi--sand { --k: #c9a24a; }
.trend { display: inline-block; font-size: .72rem; font-weight: 700; padding: 4px 10px; border-radius: 99px; }
.trend--good { background: #d8f0dc; color: #1c6b36; }
.trend--bad { background: #fde0d0; color: #b04a17; }
.trend--flat { background: #eee7d6; color: var(--muted); }

/* kartu */
.row { display: grid; gap: 20px; margin-top: 20px; }
.row--2-1 { grid-template-columns: 2fr 1fr; }
.card { position: relative; background: #fff; border: 1px solid #e6dcc8; border-radius: 20px; padding: 28px; overflow: hidden; }
.row + .card, .card + .row { margin-top: 20px; }
.card h2 { font-size: 1.5rem; color: var(--green); }
.card__sub { font-size: .84rem; color: var(--muted); margin: 4px 0 22px; }
.card__note { font-size: .74rem; color: var(--muted); margin-top: 18px; }
.card__head { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap; }

/* grafik jam */
.chart { display: grid; grid-template-columns: 40px 1fr; gap: 8px; }
.chart__y { display: flex; flex-direction: column; justify-content: space-between; height: 220px; font-size: .68rem; color: var(--muted); }
.chart__plot { position: relative; padding-bottom: 28px; }
.gl { position: absolute; left: 0; right: 0; height: 1px; background: #ebe3d2; }
.gl--100 { top: 0; } .gl--50 { top: 110px; } .gl--0 { top: 220px; }
.bars { position: relative; display: flex; gap: 8px; height: 220px; align-items: stretch; }
.bar { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.bar__track { position: relative; height: 220px; }
.bar__fill { position: absolute; left: 12%; right: 12%; bottom: 0; background: var(--green); border-radius: 8px 8px 2px 2px; transition: height .7s cubic-bezier(.2,.7,.2,1), background .2s; }
.bar:hover .bar__fill { background: #1f5a4d; }
.bar--peak .bar__fill, .bar--peak:hover .bar__fill { background: linear-gradient(to top, var(--orange-dark), var(--orange)); }
.bar__v { position: absolute; left: 0; right: 0; text-align: center; font-size: .68rem; font-weight: 700; color: var(--green); transition: bottom .7s cubic-bezier(.2,.7,.2,1); }
.bar em { margin-top: 10px; font-style: normal; font-size: .68rem; color: var(--muted); text-align: center; }

/* per meja */
.tlist { display: grid; gap: 20px; }
.trow__head { display: flex; justify-content: space-between; font-size: .95rem; margin-bottom: 8px; color: var(--green); }
.trow__track { height: 9px; border-radius: 99px; background: #ebe6d9; overflow: hidden; }
.trow__track i { display: block; height: 100%; border-radius: 99px; background: var(--green); transition: width .7s cubic-bezier(.2,.7,.2,1); }
.trow__track i.is-top { background: linear-gradient(90deg, var(--orange-dark), var(--orange)); }
.trow.is-dim { opacity: .45; }
.donut { display: flex; align-items: center; gap: 18px; margin-top: 26px; padding-top: 22px; border-top: 1px dashed #ddd2bb; }
.donut__ring { flex: none; position: relative; width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center; transition: background .5s; }
.donut__ring::before { content: ""; position: absolute; inset: 11px; border-radius: 50%; background: #fff; }
.donut__ring span { position: relative; font-weight: 700; font-size: .95rem; color: var(--green); }
.donut ul { display: grid; gap: 6px; font-size: .78rem; color: var(--muted); }
.donut li { display: flex; align-items: center; gap: 8px; }
.donut li i { width: 10px; height: 10px; border-radius: 3px; flex: none; }

/* heatmap */
.legend { display: flex; align-items: center; gap: 5px; font-size: .72rem; color: var(--muted); }
.legend i, .heat__c { display: block; border-radius: 5px; }
.legend i { width: 20px; height: 14px; }
.h0 { background: #eee8d9; } .h1 { background: #f9d9c3; } .h2 { background: #f4a373; } .h3 { background: #e0612a; }
.heat__scroll { overflow-x: auto; margin-top: 18px; padding-bottom: 6px; }
.heat { display: grid; gap: 4px; min-width: 560px; align-items: center; }
.heat__h { font-size: .66rem; font-weight: 500; text-align: center; color: var(--muted); }
.heat__d { font-size: .72rem; color: var(--muted); white-space: nowrap; }
.heat__c { height: 24px; transition: transform .15s; }
.heat__c:hover { transform: scale(1.18); position: relative; z-index: 1; box-shadow: 0 4px 10px rgba(0,0,0,.2); }

/* suara pelanggan */
.sent { display: flex; gap: 4px; height: 12px; }
.sent i { background: var(--green); border-radius: 99px 0 0 99px; transition: width .6s; }
.sent i.neg { flex: 1; background: var(--orange); border-radius: 0 99px 99px 0; }
.sent__labels { display: flex; justify-content: space-between; margin: 12px 0 16px; font-size: .9rem; color: var(--green); }
.sent__labels .neg { color: #9a3d10; }
.tema { font-size: .84rem; color: var(--muted); padding-bottom: 16px; }
.tema b { color: var(--green); }
.tabs { display: flex; gap: 8px; margin-bottom: 6px; }
.tabs button { font: inherit; font-size: .8rem; font-weight: 700; padding: 7px 16px; border-radius: 99px; border: 1.5px solid #ddd2bb; background: transparent; color: var(--green); cursor: pointer; transition: all .2s; }
.tabs button:hover { border-color: var(--green); }
.tabs button.on { background: var(--green); border-color: var(--green); color: #fff; }
.quotes li { display: grid; grid-template-columns: 200px 1fr; gap: 20px; padding: 18px 0; border-top: 1px solid #ebe3d2; animation: rise .35s both; }
.quotes li:first-child { margin-top: 10px; }
.qtag { font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.qtag--positif { color: var(--green); }
.qtag--negatif { color: #9a3d10; }
.quotes p { font-size: .94rem; }

/* prediksi */
.card--dark { background: linear-gradient(165deg, #15403a, var(--green) 60%, var(--green-deep)); border-color: var(--green); color: #fff; }
.card--dark h2 { color: #fff; }
.card--dark .card__sub { color: #aabbb3; }
.ball--c1 { right: -10px; top: -10px; --r: 10deg; }
.pred { display: flex; gap: 12px; align-items: flex-end; height: 190px; }
.pred__col { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; }
.pred__col span { font-size: .75rem; color: #cfdad4; }
.pred__col i { display: block; width: 100%; max-width: 44px; background: #8fa88a; border-radius: 6px; transition: height .6s; }
.pred__col.is-peak i { background: linear-gradient(to top, var(--orange-dark), var(--orange)); box-shadow: 0 8px 20px rgba(238,122,66,.35); }
.pred__col.is-peak span { color: var(--orange); font-weight: 700; }
.pred__col em { font-style: normal; font-size: .72rem; color: #9fb5ab; margin-top: 4px; }
.pred__top { font-weight: 700; margin-top: 22px; }
.pred__note { font-size: .78rem; color: #aabbb3; margin-top: 10px; }

.adm__note { font-size: .84rem; color: var(--muted); margin-top: 22px; }
.adm__note + .adm__note { margin-top: 10px; }
.afoot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 34px; padding-top: 22px; border-top: 1px solid #ddd2bb; font-size: .76rem; color: var(--muted); }
.afoot span:last-child { font-weight: 700; letter-spacing: .04em; font-size: .68rem; }

/* ---------- RESPONSIVE ---------- */
@media (max-width: 1000px) {
  .kpis, .filters { grid-template-columns: repeat(2, 1fr); }
  .row--2-1 { grid-template-columns: 1fr; }
  .quotes li { grid-template-columns: 1fr; gap: 6px; }
  .ball--h2 { display: none; }
}
@media (max-width: 720px) {
  .anav__in { gap: 14px; height: 68px; }
  .anav__label { display: none; }
  .anav__right { gap: 14px; }
  .anav__out { padding: 10px 18px; }
  .ahero { border-radius: 0 0 28px 28px; padding: 34px 0 110px; }
  .ball--h1 { width: 60px; height: 60px; right: 4%; bottom: 40px; }
  .abody { margin-top: -72px; }
  .card { padding: 22px 16px; }
  .chart { grid-template-columns: 32px 1fr; }
  .bars { gap: 4px; }
  .bar__v { font-size: .58rem; }
  .bar em { font-size: .58rem; }
  .bar:nth-child(even) em { visibility: hidden; }
  .afoot { flex-direction: column; }
}
@media (max-width: 520px) {
  .kpis, .filters { grid-template-columns: 1fr; }
  .chips li { flex: 1 1 100%; }
  .anav__site { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ball, .kpi, .quotes li { animation: none; }
  .bar__fill, .bar__v, .trow__track i, .pred__col i, .donut__ring, .sent i { transition: none; }
}

`;

function hideBroken(e) {
  e.currentTarget.style.visibility = "hidden";
}

/* ============================================================
   GAMBAR (opsional): simpan di  frontend/public/images/admin/
   dashboard-banner.jpg  -> foto suasana Tera di banner atas
   Kalau belum ada, banner tampil gradien hijau.
   ============================================================ */
const IMG = { banner: "/images/admin/dashboard-banner.jpg" };

/* ============================================================
   DATA CONTOH (dibuat otomatis, bukan data asli)
   Nanti ganti dengan data dari API Express, contoh:
   fetch("http://localhost:5000/api/analitik?periode=7").then(r => r.json())
   ============================================================ */
const HOURS = Array.from({ length: 14 }, (_, i) => 10 + i); // 10.00 - 23.00
const CURVE = [.30, .34, .42, .48, .52, .58, .62, .70, .78, .86, .92, .90, .82, .65];
const TABLE_W = [1.06, .94, .8];
const TABLE_NAMES = ["Meja 01", "Meja 02", "Meja 03"];
const NDAYS = 56;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDays() {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  end.setDate(end.getDate() - 1);
  const out = [];
  for (let i = NDAYS - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    const dow = d.getDay();
    const boost = dow === 0 || dow === 5 || dow === 6 ? 1.12 : 1;
    const r = rng(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
    const grid = TABLE_W.map((w) => HOURS.map((_, hi) => (r() < Math.min(0.97, CURVE[hi] * w * boost) ? 1 : 0)));
    const late = TABLE_W.map(() => HOURS.map(() => r() < 0.12));
    out.push({ date: d, dow, weekend: dow === 0 || dow === 6, grid, late });
  }
  return out;
}
const ALL_DAYS = buildDays();

const FILTER_HARI = [["all", "Semua hari"], ["weekday", "Hari kerja (Sen–Jum)"], ["weekend", "Akhir pekan (Sab–Min)"]];
const FILTER_WAKTU = [["all", "10.00–24.00"], ["siang", "Siang 10.00–18.00"], ["malam", "Malam 18.00–24.00"]];

function analyze(days, f) {
  const hrs = HOURS.map((_, i) => i).filter((i) => f.waktu === "all" || (f.waktu === "siang" ? HOURS[i] < 18 : HOURS[i] >= 18));
  const tIdx = f.meja === 0 ? [0, 1, 2] : [f.meja - 1];
  const use = days.filter((d) => f.hari === "all" || (f.hari === "weekend" ? d.weekend : !d.weekend));
  let used = 0, sessions = 0, late = 0, siang = 0, malam = 0;
  const hourSum = hrs.map(() => 0);
  const perTable = [0, 0, 0];
  use.forEach((d) => {
    [0, 1, 2].forEach((t) => {
      let prev = 0;
      hrs.forEach((hi, k) => {
        const v = d.grid[t][hi];
        if (v) perTable[t] += 1;
        if (tIdx.includes(t) && v) {
          used += 1;
          hourSum[k] += 1;
          if (HOURS[hi] < 18) siang += 1; else malam += 1;
          if (!prev) { sessions += 1; if (d.late[t][hi]) late += 1; }
        }
        prev = v;
      });
    });
  });
  const avail = use.length * tIdx.length * hrs.length;
  return {
    days: use, hrs, tIdx, used, sessions, late, avail, siang, malam, perTable,
    perTableCap: use.length * hrs.length,
    rate: avail ? (used / avail) * 100 : 0,
    avgMin: sessions ? (used * 60) / sessions : 0,
    latePct: sessions ? (late / sessions) * 100 : 0,
    hourly: hrs.map((_, k) => (use.length ? (hourSum[k] / (use.length * tIdx.length)) * 100 : 0)),
  };
}

const SUARA = {
  positif: 24,
  negatif: 6,
  tema: [["Pelayanan", 12], ["Menu", 10], ["Fasilitas", 8]],
  kutipan: [
    { tipe: "positif", tema: "Menu", teks: "Minumannya enak, pilihan menunya banyak." },
    { tipe: "negatif", tema: "Pelayanan", teks: "Informasi antrean perlu lebih mudah dipantau." },
    { tipe: "positif", tema: "Fasilitas", teks: "Tempatnya nyaman untuk kumpul bersama." },
    { tipe: "positif", tema: "Pelayanan", teks: "Stafnya ramah dan cepat memanggil giliran." },
    { tipe: "negatif", tema: "Fasilitas", teks: "Di jam ramai, tempat duduk terasa kurang." },
    { tipe: "positif", tema: "Menu", teks: "Snack-nya cocok dimakan sambil main." },
  ],
};

/* ---------------- HELPER ---------------- */
const pad = (n) => String(n).padStart(2, "0");
const jam = (h) => `${pad(h)}.00`;
const fmt = (n, d = 0) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const tglPendek = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
function rangeLabel(days) {
  if (!days.length) return "-";
  const a = days[0].date, b = days[days.length - 1].date;
  const m = (d) => d.toLocaleDateString("id-ID", { month: "short" });
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${m(b)} ${b.getFullYear()}`
    : `${a.getDate()} ${m(a)} – ${b.getDate()} ${m(b)} ${b.getFullYear()}`;
}

/* angka yang menghitung naik/turun dengan halus */
function useCount(target, dur = 700) {
  const [v, setV] = useState(target);
  const last = useRef(target);
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = last.current;
    if (reduce || from === target) { setV(target); last.current = target; return undefined; }
    let raf;
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const val = from + (target - from) * (1 - Math.pow(1 - k, 3));
      last.current = val;
      setV(val);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return v;
}
function Num({ value, d = 0, suffix = "" }) {
  const v = useCount(value);
  return <>{fmt(v, d)}{suffix}</>;
}

function Icon({ name }) {
  const P = {
    sesi: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
    waktu: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
    gauge: <><path d="M4 17a8 8 0 1 1 16 0" /><path d="M12 17l4-6" /></>,
    late: <><circle cx="12" cy="13" r="7" /><path d="M12 9v4M9 3h6" /></>,
  };
  return <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>;
}

function Trend({ cur, prev, mode = "pct", goodUp = true }) {
  if (!prev) return null;
  const diff = mode === "pct" ? ((cur - prev) / prev) * 100 : cur - prev;
  if (!isFinite(diff) || Math.abs(diff) < 0.05) return <span className="trend trend--flat">• stabil</span>;
  const up = diff > 0;
  const good = up === goodUp;
  return (
    <span className={`trend ${good ? "trend--good" : "trend--bad"}`}>
      {up ? "▲" : "▼"} {fmt(Math.abs(diff), mode === "pct" ? 0 : 1)}{mode === "pct" ? "%" : " poin"}
    </span>
  );
}

function Ball({ n, color, size = 56, className = "" }) {
  return (
    <span className={`ball ${className}`} style={{ "--c": color, "--s": `${size}px` }} aria-hidden="true"><b>{n}</b></span>
  );
}

/* ---------------- HALAMAN DASHBOARD ---------------- */
function Dashboard() {
  const [periode, setPeriode] = useState(7);
  const [hari, setHari] = useState("all");
  const [meja, setMeja] = useState(0);
  const [waktu, setWaktu] = useState("all");
  const [tab, setTab] = useState("semua");

  const f = { hari, meja, waktu };
  const curDays = ALL_DAYS.slice(-periode);
  const prevDays = ALL_DAYS.slice(-periode * 2, -periode);
  const A = useMemo(() => analyze(curDays, f), [periode, hari, meja, waktu]); // eslint-disable-line
  const B = useMemo(() => analyze(prevDays, f), [periode, hari, meja, waktu]); // eslint-disable-line

  /* ringkasan */
  const peakIdx = A.hourly.length ? A.hourly.indexOf(Math.max(...A.hourly)) : -1;
  const peakHour = peakIdx >= 0 ? HOURS[A.hrs[peakIdx]] : null;
  const favT = A.perTable.indexOf(Math.max(...A.perTable));
  const maxTable = Math.max(...A.perTable, 1);

  /* heatmap: maksimal 14 hari terakhir */
  const heatDays = A.days.slice(-14);
  const heat = heatDays.map((d) => ({
    d,
    cells: A.hrs.map((hi) => A.tIdx.reduce((s, t) => s + d.grid[t][hi], 0)),
  }));

  /* prediksi besok: rata-rata hari yang sama di data */
  const besok = new Date();
  besok.setDate(besok.getDate() + 1);
  const sama = ALL_DAYS.filter((d) => d.dow === besok.getDay());
  const prediksi = [18, 19, 20, 21, 22].map((h) => {
    const hi = HOURS.indexOf(h);
    const avg = sama.reduce((s, d) => s + d.grid[0][hi] + d.grid[1][hi] + d.grid[2][hi], 0) / (sama.length || 1);
    return { h, n: Math.min(3, Math.round(avg)) };
  });
  const maxN = Math.max(...prediksi.map((p) => p.n));
  const ramai = prediksi.filter((p) => p.n === maxN);
  const ramaiLabel = ramai.length > 1 ? `${jam(ramai[0].h)}–${jam(ramai[ramai.length - 1].h)}` : jam(ramai[0].h);

  const sP = A.siang + A.malam ? (A.siang / (A.siang + A.malam)) * 100 : 50;
  const kutipan = SUARA.kutipan.filter((k) => tab === "semua" || k.tipe === tab);
  const totalSuara = SUARA.positif + SUARA.negatif;
  const pPos = (SUARA.positif / totalSuara) * 100;

  return (
    <>
      <style>{css}</style>

      {/* ===== NAV ADMIN ===== */}
      <header className="anav">
        <div className="container anav__in">
          <a href="/admin" className="logo">tera<small>Cafe & Billiard</small></a>
          <span className="anav__label">Analitik / Owner</span>
          <div className="anav__right">
            <a href="/" className="anav__site">Lihat website ↗</a>
            <button
              type="button"
              className="anav__out"
              onClick={() => {
                /* TODO: hapus token login admin, lalu arahkan ke halaman login admin */
                window.location.href = "/";
              }}
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="adm">
        {/* ===== BANNER ===== */}
        <section className="ahero">
          <div className="ahero__bg"><img src={IMG.banner} alt="" onError={hideBroken} /></div>
          <Ball n="8" color="#14181a" size={84} className="ball--h1" />
          <Ball n="5" color="#ee7a42" size={54} className="ball--h2" />
          <div className="container ahero__in">
            <div className="ahero__top">
              <div>
                <p className="eyebrow">Ringkasan bisnis</p>
                <h1>Kenali ritme Tera.</h1>
                <p className="ahero__sub">Pantau jam ramai, pemakaian meja, dan suara pelanggan dalam satu layar.</p>
              </div>
              <span className="demo-pill">Ilustrasi • bukan data aktual</span>
            </div>
            <ul className="chips">
              <li><span>Jam tersibuk</span><b>{peakHour !== null ? `${jam(peakHour)} (${fmt(Math.max(...A.hourly))}%)` : "-"}</b></li>
              <li><span>Meja terfavorit</span><b>{A.used ? `${TABLE_NAMES[favT]} (${A.perTable[favT]} jam)` : "-"}</b></li>
              <li><span>Prediksi ramai besok</span><b>{ramaiLabel}</b></li>
            </ul>
          </div>
        </section>

        <div className="container abody">
          {/* ===== FILTER ===== */}
          <div className="filters">
            <label className="fsel">
              <span>Periode</span>
              <select value={periode} onChange={(e) => setPeriode(Number(e.target.value))}>
                {[7, 14, 28].map((n) => (
                  <option key={n} value={n}>{n} hari • {rangeLabel(ALL_DAYS.slice(-n))}</option>
                ))}
              </select>
            </label>
            <label className="fsel">
              <span>Hari</span>
              <select value={hari} onChange={(e) => setHari(e.target.value)}>
                {FILTER_HARI.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="fsel">
              <span>Meja</span>
              <select value={meja} onChange={(e) => setMeja(Number(e.target.value))}>
                <option value={0}>Semua meja</option>
                {TABLE_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
              </select>
            </label>
            <label className="fsel">
              <span>Waktu</span>
              <select value={waktu} onChange={(e) => setWaktu(e.target.value)}>
                {FILTER_WAKTU.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>

          {/* ===== KPI ===== */}
          <div className="kpis">
            <article className="kpi kpi--main">
              <Icon name="sesi" />
              <p className="kpi__label">Total sesi</p>
              <p className="kpi__num"><Num value={A.sessions} /></p>
              <p className="kpi__sub"><Num value={A.used} /> jam pemakaian</p>
              <Trend cur={A.sessions} prev={B.sessions} />
            </article>
            <article className="kpi kpi--aqua">
              <Icon name="waktu" />
              <p className="kpi__label">Rata-rata bermain</p>
              <p className="kpi__num"><Num value={A.avgMin} suffix=" menit" /></p>
              <p className="kpi__sub">{A.used} jam ÷ {A.sessions} sesi</p>
              <Trend cur={A.avgMin} prev={B.avgMin} />
            </article>
            <article className="kpi kpi--orange">
              <Icon name="gauge" />
              <p className="kpi__label">Tingkat pemakaian</p>
              <p className="kpi__num"><Num value={A.rate} d={1} suffix="%" /></p>
              <p className="kpi__sub">{A.used} dari {A.avail} jam tersedia</p>
              <Trend cur={A.rate} prev={B.rate} mode="pt" />
            </article>
            <article className="kpi kpi--sand">
              <Icon name="late" />
              <p className="kpi__label">Terlambat &gt;10 menit</p>
              <p className="kpi__num"><Num value={A.latePct} d={1} suffix="%" /></p>
              <p className="kpi__sub">{A.late} dari {A.sessions} giliran</p>
              <Trend cur={A.latePct} prev={B.latePct} mode="pt" goodUp={false} />
            </article>
          </div>

          {/* ===== JAM + MEJA ===== */}
          <div className="row row--2-1">
            <section className="card">
              <h2>Pemakaian menurut jam</h2>
              <p className="card__sub">Rata-rata keterisian meja • {periode} hari terakhir</p>
              <div className="chart">
                <div className="chart__y"><span>100%</span><span>50%</span><span>0%</span></div>
                <div className="chart__plot">
                  <i className="gl gl--100" /><i className="gl gl--50" /><i className="gl gl--0" />
                  <div className="bars">
                    {A.hourly.map((v, k) => (
                      <div key={HOURS[A.hrs[k]]} className={`bar ${k === peakIdx ? "bar--peak" : ""}`} title={`${jam(HOURS[A.hrs[k]])} • ${fmt(v)}%`}>
                        <div className="bar__track">
                          <span className="bar__v" style={{ bottom: `calc(${v}% + 6px)` }}>{fmt(v)}%</span>
                          <i className="bar__fill" style={{ height: `${v}%` }} />
                        </div>
                        <em>{jam(HOURS[A.hrs[k]])}</em>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="card__note">Data ilustratif untuk mengevaluasi tata letak, bukan hasil analisis operasional.</p>
            </section>

            <section className="card">
              <h2>Pemakaian per meja</h2>
              <p className="card__sub">Total {A.perTable.reduce((a, b) => a + b, 0)} jam • {rangeLabel(A.days)}</p>
              <div className="tlist">
                {TABLE_NAMES.map((n, i) => (
                  <div key={n} className={`trow ${meja && meja - 1 !== i ? "is-dim" : ""}`}>
                    <div className="trow__head"><b>{n}</b><span>{A.perTable[i]} jam</span></div>
                    <div className="trow__track"><i className={i === favT ? "is-top" : ""} style={{ width: `${(A.perTable[i] / maxTable) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
              <div className="donut">
                <div className="donut__ring" style={{ background: `conic-gradient(var(--orange) 0 ${sP}%, var(--green) ${sP}% 100%)` }}>
                  <span>{fmt(sP)}%</span>
                </div>
                <ul>
                  <li><i style={{ background: "var(--orange)" }} />Siang (10.00–18.00) • {A.siang} jam</li>
                  <li><i style={{ background: "var(--green)" }} />Malam (18.00–24.00) • {A.malam} jam</li>
                </ul>
              </div>
            </section>
          </div>

          {/* ===== HEATMAP ===== */}
          <section className="card">
            <div className="card__head">
              <div>
                <h2>Peta kepadatan</h2>
                <p className="card__sub">Berapa meja terpakai tiap jam • {heat.length} hari terakhir</p>
              </div>
              <div className="legend" aria-hidden="true">
                <span>Sepi</span><i className="h0" /><i className="h1" /><i className="h2" /><i className="h3" /><span>Penuh</span>
              </div>
            </div>
            {heat.length === 0 ? (
              <p className="muted">Tidak ada data untuk filter ini.</p>
            ) : (
              <div className="heat__scroll">
                <div className="heat" style={{ gridTemplateColumns: `64px repeat(${A.hrs.length}, minmax(26px, 1fr))` }}>
                  <span />
                  {A.hrs.map((hi) => <b key={hi} className="heat__h">{pad(HOURS[hi])}</b>)}
                  {heat.map((row) => (
                    <Fragment key={row.d.date.toISOString()}>
                      <span className="heat__d">{row.d.date.toLocaleDateString("id-ID", { weekday: "short" })} {row.d.date.getDate()}</span>
                      {row.cells.map((c, i) => (
                        <i
                          key={i}
                          className={`heat__c h${Math.round((c / A.tIdx.length) * 3)}`}
                          title={`${tglPendek(row.d.date)} • ${jam(HOURS[A.hrs[i]])} • ${c}/${A.tIdx.length} meja terpakai`}
                        />
                      ))}
                    </Fragment>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* ===== SUARA + PREDIKSI ===== */}
          <div className="row row--2-1">
            <section className="card">
              <h2>Suara pelanggan</h2>
              <p className="card__sub">{totalSuara} masukan anonim • contoh hasil pengelompokan</p>
              <div className="sent" role="img" aria-label={`${SUARA.positif} positif, ${SUARA.negatif} negatif`}>
                <i style={{ width: `${pPos}%` }} /><i className="neg" />
              </div>
              <div className="sent__labels">
                <b>{SUARA.positif} positif ({fmt(pPos)}%)</b>
                <b className="neg">{SUARA.negatif} negatif ({fmt(100 - pPos)}%)</b>
              </div>
              <p className="tema">
                Tema:{" "}
                {SUARA.tema.map(([t, n], i) => (
                  <span key={t}>{t} <b>{n}</b>{i < SUARA.tema.length - 1 ? "  /  " : ""}</span>
                ))}
              </p>

              <div className="tabs" role="tablist">
                {[["semua", "Semua"], ["positif", "Positif"], ["negatif", "Negatif"]].map(([v, l]) => (
                  <button key={v} type="button" role="tab" aria-selected={tab === v} className={tab === v ? "on" : ""} onClick={() => setTab(v)}>{l}</button>
                ))}
              </div>
              <ul className="quotes">
                {kutipan.map((k) => (
                  <li key={k.teks}>
                    <span className={`qtag qtag--${k.tipe}`}>{k.tipe} / {k.tema}</span>
                    <p>“{k.teks}”</p>
                  </li>
                ))}
              </ul>
              <p className="card__note">Seluruh kutipan adalah contoh buatan untuk demo.</p>
            </section>

            <section className="card card--dark">
              <Ball n="3" color="#3cc4df" size={46} className="ball--c1" />
              <h2>Perkiraan jam ramai</h2>
              <p className="card__sub">{tglPendek(besok)} • ilustrasi prediksi per jam</p>
              <div className="pred">
                {prediksi.map((p) => (
                  <div key={p.h} className={`pred__col ${p.n === maxN ? "is-peak" : ""}`}>
                    <span>{p.n}/3</span>
                    <i style={{ height: `${Math.max(8, (p.n / 3) * 100)}%` }} />
                    <em>{jam(p.h)}</em>
                  </div>
                ))}
              </div>
              <p className="pred__top">Contoh potensi ramai: {ramaiLabel}</p>
              <p className="pred__note">Belum terhubung model prediksi.<br />Bukan acuan penjadwalan operasional.</p>
            </section>
          </div>

          <p className="adm__note">Catatan demo: angka dibuat untuk memperagakan dashboard. Kapasitas contoh 3 meja × 14 jam × 7 hari = 294 jam.</p>
          <p className="adm__note">Data historis, aturan tarif siang/malam, dan validasi akhir use case masih perlu dikonfirmasi bersama PIC.</p>

          <footer className="afoot">
            <span>© {new Date().getFullYear()} Tera Cafe & Billiard • Magetan</span>
            <span>DEMO MVP • DATA CONTOH • BUKAN OPERASIONAL LANGSUNG</span>
          </footer>
        </div>
      </main>
    </>
  );
}

export default Dashboard;
