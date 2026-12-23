import { useState, useEffect, useCallback } from "react";
import useLiveTables from "../../hooks/useLiveTables";
import { createBooking, joinQueue, getQueueEntry, leaveQueue, getWeeklyScores, postScore } from "../../services/api";

/* ============================================================
   HALAMAN BILLIARD TERA — satu file (struktur + CSS + JS)
   Isi: cek meja & booking, plus daftar tunggu (tombol di bawah halaman).
   Alamat: /billiard   |   daftar tunggu langsung: /billiard#antrean
   GAMBAR: simpan di  frontend/public/images/billiard/  (daftar nama ada di objek IMG)
   Data meja masih contoh (lihat TODO untuk sambung ke Express).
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
.bpage { background: var(--cream); padding-bottom: 70px; overflow-x: clip; }
.muted { color: var(--muted); font-size: .88rem; }

/* animasi masuk */
.rise { animation: rise .6s cubic-bezier(.2,.7,.2,1) both; }
@keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 currentColor; } 70% { box-shadow: 0 0 0 7px transparent; } 100% { box-shadow: 0 0 0 0 transparent; } }
@keyframes bob { 0%, 100% { transform: translateY(0) rotate(var(--r, 0deg)); } 50% { transform: translateY(-12px) rotate(var(--r, 0deg)); } }

/* bola billiard (CSS murni) */
.ball { position: absolute; width: var(--s); height: var(--s); border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle at 30% 28%, rgba(255,255,255,.55) 0, rgba(255,255,255,0) 32%), var(--c); box-shadow: inset -6px -8px 14px rgba(0,0,0,.35), 0 14px 24px rgba(0,0,0,.28); animation: bob 6s ease-in-out infinite; }
.ball b { width: 44%; height: 44%; border-radius: 50%; background: #fff; color: #111; display: grid; place-items: center; font-size: calc(var(--s) * .2); font-weight: 700; line-height: 1; }

/* ---------- HERO ---------- */
.bhero { position: relative; background: radial-gradient(800px 420px at 85% 10%, rgba(60,196,223,.18), transparent 60%), radial-gradient(600px 400px at 0% 100%, rgba(238,122,66,.14), transparent 60%), var(--green); border-radius: 0 0 44px 44px; padding: 60px 0 150px; overflow: hidden; }
.bhero__grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 50px; align-items: center; }
.bhero h1 { color: #fff; font-size: clamp(2.6rem, 6vw, 4.8rem); }
.bhero h1 em { color: var(--orange); display: block; }
.bhero__sub { color: #cbd8d1; max-width: 50ch; margin: 18px 0 24px; }
.bhero__meta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.bhero__stamp { font-size: .75rem; color: #9fb5ab; }
.pill { display: inline-flex; align-items: center; gap: 9px; padding: 8px 16px; border-radius: 99px; font-size: .82rem; font-weight: 700; }
.pill i { width: 9px; height: 9px; border-radius: 50%; background: currentColor; animation: pulse 1.8s infinite; }
.pill--ok { background: #d8f0dc; color: #1c6b36; }
.pill--busy { background: #fde0d0; color: #b04a17; }
.facts { display: flex; flex-wrap: wrap; gap: 14px 34px; margin-top: 34px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,.14); }
.facts li { display: flex; flex-direction: column; }
.facts b { font-family: var(--serif); font-size: 1.7rem; font-weight: 600; color: var(--orange); line-height: 1.1; }
.facts span { font-size: .75rem; letter-spacing: .08em; text-transform: uppercase; color: #9fb5ab; }

.bhero__visual { position: relative; padding: 18px 0 28px; }
.bhero__photo { aspect-ratio: 4 / 3.6; border-radius: 130px 18px 18px 18px; overflow: hidden; background: linear-gradient(135deg, #217a58, #0e3f31); box-shadow: 0 30px 60px rgba(0,0,0,.35); position: relative; }
.bhero__photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(10,33,29,.35), transparent 50%); pointer-events: none; }
.bhero__photo img { width: 100%; height: 100%; object-fit: cover; }
.ball--a { left: -34px; bottom: 6px; --r: -8deg; }
.ball--b { right: 30px; bottom: -6px; animation-delay: -2s; }
.ball--c { left: 40%; top: -4px; animation-delay: -4s; }
.bhero__sticker { position: absolute; top: -6px; right: -10px; width: 96px; height: 96px; border-radius: 50%; background: var(--orange); color: #fff; display: grid; place-items: center; text-align: center; font-family: var(--serif); font-weight: 600; font-size: 1.05rem; line-height: 1.05; transform: rotate(14deg); box-shadow: 0 10px 24px rgba(0,0,0,.3); }

/* ---------- BODY ---------- */
.bbody { position: relative; z-index: 2; margin-top: -100px; }

/* badge status */
.badge { display: inline-flex; align-items: center; gap: 7px; font-size: .74rem; font-weight: 700; padding: 6px 13px; border-radius: 99px; white-space: nowrap; }
.badge::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.badge--kosong { background: #d8f0dc; color: #1c6b36; }
.badge--kosong::before { animation: pulse 1.8s infinite; }
.badge--terpakai { background: #fde0d0; color: #b04a17; }

/* kartu meja */
.tgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
.tcard { background: #fff; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 18px 40px rgba(16,48,42,.14); border: 2px solid transparent; transition: transform .3s, box-shadow .3s, border-color .3s; }
.tcard:hover { transform: translateY(-6px); box-shadow: 0 26px 50px rgba(16,48,42,.2); }
.tcard.is-chosen { border-color: var(--orange); }
.tcard__media { position: relative; aspect-ratio: 16 / 10; background: linear-gradient(135deg, #217a58, #0e3f31); overflow: hidden; }
.tcard__media img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s; }
.tcard:hover .tcard__media img { transform: scale(1.06); }
.tcard--terpakai .tcard__media img { filter: saturate(.55) brightness(.82); }
.tcard__media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(10,33,29,.55), transparent 55%); pointer-events: none; }
.tcard__no { position: absolute; left: 16px; bottom: 6px; z-index: 1; font-family: var(--serif); font-size: 3.6rem; font-weight: 600; color: rgba(255,255,255,.85); line-height: 1; }
.tcard__media .badge { position: absolute; top: 14px; right: 14px; z-index: 1; }
.tcard__chosen { position: absolute; top: 14px; left: 14px; z-index: 1; background: var(--orange); color: #fff; font-size: .74rem; font-weight: 700; padding: 6px 12px; border-radius: 99px; }
.tcard__body { padding: 22px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.tcard__body h2 { font-size: 1.8rem; color: var(--green); margin-bottom: 4px; }
.tcard__price { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.tcard__price strong { font-size: 1.9rem; font-weight: 700; color: var(--green); letter-spacing: -.02em; }
.tcard__price span { font-size: .8rem; color: var(--muted); }
.tcard__night, .tcard__info { font-size: .85rem; color: var(--muted); }
.tcard__info { margin: 4px 0 14px; padding-top: 10px; border-top: 1px dashed #ddd2bb; }
.tcard .btn { margin-top: auto; }
.btn:disabled { cursor: not-allowed; opacity: .75; }
.btn:disabled:hover { transform: none; }

/* panel */
.bgrid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 22px; margin-top: 26px; align-items: start; }
.panel { position: relative; background: #fff; border: 1px solid #e6dcc8; border-radius: 20px; padding: 30px; }
.panel h2 { color: var(--green); font-size: 1.9rem; }
.panel--form { border-top: 5px solid var(--orange); }
.panel--mint { background: var(--mint); border-color: transparent; overflow: hidden; }
.ball--corner { right: -10px; top: -10px; --r: 10deg; opacity: .95; }
.steps { display: flex; gap: 14px; flex-wrap: wrap; margin: 10px 0 24px; font-size: .75rem; color: #9aa59f; }
.steps li.on { color: var(--green); font-weight: 700; }
.steps li + li::before { content: "/"; margin-right: 14px; color: #c9c2b0; font-weight: 400; }

.fgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 18px; }
.field { display: flex; flex-direction: column; gap: 8px; }
.field + .fgrid { margin-top: 16px; }
.field span { font-size: .8rem; font-weight: 700; color: var(--green); }
.field input, .field select { width: 100%; font: inherit; font-size: .95rem; color: var(--ink); background: var(--cream); border: 1.5px solid #e6dcc8; border-radius: 10px; padding: 13px 14px; transition: border-color .2s, box-shadow .2s; }
.field select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 34px; }
.field input:focus, .field select:focus { outline: none; border-color: var(--orange); box-shadow: 0 0 0 4px rgba(238,122,66,.15); }
.hint { font-size: .78rem; color: var(--muted); margin: 14px 0 18px; }
.error { background: #fde0d0; color: #9a3d10; padding: 10px 14px; border-radius: 8px; font-size: .85rem; margin-bottom: 14px; }
form .btn { margin-top: 6px; }
form .hint:last-child { margin: 12px 0 0; }

.sum__top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 14px 0 6px; color: var(--green); }
.tag { font-size: .72rem; font-weight: 700; padding: 4px 11px; border-radius: 99px; }
.tag--day { background: #fff3c9; color: #7a5a00; }
.tag--night { background: var(--green); color: #fff; }
.sum__date { color: var(--muted); }
.panel--mint hr { border: 0; border-top: 1px solid #c7d3c2; margin: 18px 0; }
.sum__label { color: var(--muted); font-size: .9rem; }
.sum__total { font-size: 2.6rem; font-weight: 700; color: var(--green); letter-spacing: -.02em; line-height: 1.2; margin: 4px 0 10px; background: linear-gradient(transparent 70%, rgba(238,122,66,.35) 70%); display: inline-block; }
.sum__pay { font-weight: 500; margin-bottom: 14px; }

.done { display: grid; gap: 12px; }
.done__code { font-size: clamp(2.6rem, 8vw, 4rem); font-weight: 700; color: var(--orange-dark); letter-spacing: -.02em; line-height: 1; }
.done .btn { justify-self: start; }
.full-note { margin-top: 22px; }

/* cara main */
/* kartu booking WhatsApp */
.wabook { margin-top: 26px; display: flex; align-items: center; justify-content: space-between; gap: 22px; flex-wrap: wrap; background: #fff; border: 1px solid #e6dcc8; border-top: 5px solid var(--orange); border-radius: 18px; padding: 28px 32px; scroll-margin-top: 110px; }
.wabook h2 { font-size: clamp(1.8rem, 3.4vw, 2.3rem); color: var(--green); margin-bottom: 8px; }
.wabook p { font-size: .88rem; color: var(--muted); }
.wabook__num { margin-top: 10px; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; font-weight: 700; color: var(--green) !important; }
.wabook__pick { background: var(--orange); color: #fff; font-size: .72rem; font-weight: 700; padding: 4px 12px; border-radius: 99px; }
.wabook .btn { flex: none; padding: 15px 28px; }

.howto { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 26px; }
.howto__item { display: flex; gap: 16px; align-items: flex-start; border-radius: 16px; padding: 22px; background: #fff; border: 1px solid #e6dcc8; transition: transform .25s; }
.howto__item:hover { transform: translateY(-3px); }
.howto__no { flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: #fff; font-size: .95rem; }
.howto__item--orange .howto__no { background: var(--orange); }
.howto__item--aqua .howto__no { background: #1fa8c4; }
.howto__item--green .howto__no { background: var(--green); }
.howto h3 { font-family: var(--sans); font-size: 1.05rem; font-weight: 700; color: var(--green); margin-bottom: 4px; }
.howto p { font-size: .86rem; color: var(--muted); }

/* stempel */
.stamps { margin-top: 26px; display: grid; grid-template-columns: 1.4fr 1fr; background: var(--green); color: #fff; border-radius: 22px; overflow: hidden; }
.stamps__text { padding: 34px; }
.stamps__text h3 { font-size: 2.3rem; margin-bottom: 10px; color: #fff; }
.stamps__text p:not(.eyebrow) { color: #cbd8d1; max-width: 46ch; }
.stamps small { display: block; margin-top: 12px; color: #9fb5ab; font-size: .78rem; }
.stampgrid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 8px; margin-top: 22px; max-width: 520px; }
.stamp { aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; font-size: .78rem; font-weight: 700; border: 2px dashed rgba(255,255,255,.3); color: rgba(255,255,255,.55); }
.stamp--on { background: var(--orange); border: 2px solid var(--orange); color: #fff; box-shadow: 0 6px 14px rgba(238,122,66,.4); }
.stamp--gift { border-color: #f6c85f; color: #f6c85f; font-size: .5rem; letter-spacing: .02em; }
.stamps__photo { min-height: 260px; background: linear-gradient(135deg, #217a58, #0e3f31); position: relative; }
.stamps__photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

.textlink { display: inline-block; margin-top: 22px; background: none; border: 0; border-bottom: 1px solid #d9ceb8; padding: 0 0 14px; width: 100%; text-align: left; font: inherit; font-size: .95rem; color: var(--ink); cursor: pointer; transition: color .2s, padding-left .2s; }
.textlink:hover { color: var(--orange-dark); padding-left: 6px; }

/* ---------- DAFTAR TUNGGU ---------- */
.alert { background: #fbe4d3; border: 1px solid #f2c9ac; border-left: 6px solid var(--orange); border-radius: 16px; padding: 22px 26px; display: flex; justify-content: space-between; gap: 16px; align-items: center; flex-wrap: wrap; color: #8d3d14; box-shadow: 0 18px 40px rgba(16,48,42,.12); }
.alert h3 { font-family: var(--sans); font-size: 1.15rem; font-weight: 700; margin-bottom: 8px; }
.alert__list { display: flex; flex-wrap: wrap; gap: 8px; }
.alert__list li { background: rgba(255,255,255,.65); border-radius: 99px; padding: 4px 12px; font-size: .8rem; font-weight: 500; }
.alert > span { font-size: .68rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.wgrid { display: grid; grid-template-columns: 1fr 1.1fr; gap: 24px; margin-top: 24px; align-items: stretch; }
.wgrid .panel .field { margin-top: 16px; }
.wgrid .panel .fgrid { margin-bottom: 8px; }
.wgrid .panel h2 { margin-bottom: 4px; }

.ticket { --tpad: 30px; position: relative; overflow: hidden; background: linear-gradient(160deg, #15403a, var(--green) 55%, var(--green-deep)); color: #fff; border-radius: 20px; padding: var(--tpad); display: flex; flex-direction: column; gap: 10px; box-shadow: 0 22px 44px rgba(16,48,42,.25); }
.ball--ticket { right: -14px; top: -14px; --r: 12deg; }
.ticket__code { font-size: clamp(3.4rem, 9vw, 5.4rem); font-weight: 700; letter-spacing: -.03em; line-height: 1; margin: 10px 0 4px; color: var(--cream); }
.queue { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.queue__dot { width: 26px; height: 26px; border-radius: 50%; background: rgba(255,255,255,.22); border: 2px solid rgba(255,255,255,.35); }
.queue__dot--me { width: auto; height: 26px; padding: 0 12px; border-radius: 99px; background: var(--orange); border-color: var(--orange); font-size: .72rem; font-weight: 700; display: grid; place-items: center; }
.ticket h3 { font-family: var(--sans); font-size: 1.4rem; font-weight: 700; }
.ticket p { color: #cfdad4; font-size: .92rem; }
.ticket .ticket__name { color: var(--orange); font-weight: 700; }
.ticket__foot { position: relative; margin-top: auto; padding-top: 20px; border-top: 2px dashed rgba(255,255,255,.25); display: flex; flex-direction: column; gap: 12px; }
.ticket__foot::before, .ticket__foot::after { content: ""; position: absolute; top: -11px; width: 20px; height: 20px; border-radius: 50%; background: var(--cream); }
.ticket__foot::before { left: calc(var(--tpad) * -1 - 10px); }
.ticket__foot::after { right: calc(var(--tpad) * -1 - 10px); }
.ticket__refresh { align-self: flex-end; background: none; border: 0; color: var(--orange); font: inherit; font-weight: 700; font-size: .9rem; cursor: pointer; }
.ticket__refresh:disabled { opacity: .45; cursor: not-allowed; }
.ticket__refresh i { display: inline-block; font-style: normal; }
.ticket__refresh i.spin { animation: rot .7s linear infinite; }
@keyframes rot { to { transform: rotate(360deg); } }

.tolerance { margin-top: 24px; background: var(--mint); border-radius: 20px; padding: 26px 30px; display: grid; grid-template-columns: 110px 1fr; gap: 26px; align-items: center; }
.tolerance__ring { width: 104px; height: 104px; border-radius: 50%; background: conic-gradient(var(--orange) 0 75%, #c9d6c4 75% 100%); display: grid; place-items: center; align-content: center; position: relative; }
.tolerance__ring::before { content: ""; position: absolute; inset: 9px; border-radius: 50%; background: var(--mint); }
.tolerance__ring b, .tolerance__ring span { position: relative; z-index: 1; line-height: 1; }
.tolerance__ring b { font-family: var(--serif); font-size: 2.4rem; color: var(--green); }
.tolerance__ring span { font-size: .68rem; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); margin-top: 2px; }
.tolerance h3 { font-family: var(--sans); font-size: 1.1rem; font-weight: 700; color: var(--green); margin-bottom: 6px; }
.tolerance p { color: var(--muted); font-size: .88rem; max-width: 70ch; }

.nav__links a.is-active:not(.btn) { color: var(--orange); }

/* ---------- RESPONSIVE ---------- */
@media (max-width: 960px) {
  .bhero { padding: 44px 0 130px; }
  .bhero__grid { grid-template-columns: 1fr; gap: 34px; }
  .bhero__visual { max-width: 520px; width: 100%; margin-inline: auto; }
  .bgrid, .wgrid { grid-template-columns: 1fr; }
  .stamps { grid-template-columns: 1fr; }
  .stamps__photo { min-height: 220px; order: -1; }
  .howto { grid-template-columns: 1fr; }
}
@media (max-width: 860px) {
  .tgrid { grid-template-columns: 1fr; }
  .tcard__media { aspect-ratio: 16 / 9; }
}
@media (max-width: 720px) {
  .nav__links a:last-child { border-bottom: 0; }
  .nav__burger { display: flex; }
  .nav__links { position: absolute; top: 72px; left: 0; right: 0; background: var(--green); flex-direction: column; align-items: stretch; gap: 0; padding: 8px 20px 20px; display: none; border-bottom: 1px solid rgba(255,255,255,.1); }
  .nav__links.is-open { display: flex; }
  .nav__links a:not(.btn) { padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,.08); }
  .nav__cta { margin-top: 14px; }
  .bpage { padding-bottom: 50px; }
  .bhero { border-radius: 0 0 28px 28px; padding-bottom: 110px; }
  .bbody { margin-top: -80px; }
  .facts { gap: 12px 24px; }
  .ball--a { left: -10px; width: 56px; height: 56px; }
  .ball--c { display: none; }
  .bhero__sticker { width: 78px; height: 78px; font-size: .9rem; right: 0; }
  .panel { padding: 24px 18px; }
  .tolerance { grid-template-columns: 1fr; gap: 14px; padding: 22px 20px; justify-items: start; }
  .ticket { --tpad: 20px; padding: var(--tpad); }
  .stamps__text { padding: 26px 20px; }
  .stampgrid { grid-template-columns: repeat(5, 1fr); }
  .stamp--gift { font-size: .6rem; }
  .footer__grid { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .wabook { padding: 22px 18px; }
  .wabook .btn { width: 100%; }
}
@media (max-width: 520px) {
  .fgrid { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .rise, .ball, .pill i, .badge::before { animation: none; }
  .tcard, .tcard__media img, .howto__item, .textlink { transition: none; }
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

/* ============================================================
   GAMBAR: simpan di  frontend/public/images/billiard/
   Gambar belum ada? Tidak apa-apa, tampil latar hijau "felt" dulu.
   ============================================================ */
const IMG = {
  hero: "/images/billiard/billiard-hero.jpg",       // foto besar di bagian atas (suasana main billiard)
  meja: {
    1: "/images/billiard/meja-01.jpg",               // foto Meja 01
    2: "/images/billiard/meja-02.jpg",               // foto Meja 02
    3: "/images/billiard/meja-03.jpg",               // foto Meja 03
  },
  stempel: "/images/billiard/billiard-stempel.jpg",  // foto di samping kartu stempel
};

function hideBroken(e) {
  e.currentTarget.style.visibility = "hidden";
}

/* Status & tarif meja diambil dari API (GET /tables, SSE /tables/stream). */
const STATUS_LABEL = { kosong: "Kosong", terpakai: "Terpakai", antrean: "Ditahan" };
const WA_NUMBER = "6282236619600"; // 0822-361-9600 (format internasional, tanpa 0 di depan)
const WA_DISPLAY = "0822-361-9600";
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

const JAM_OPTIONS = Array.from({ length: JAM_TUTUP - JAM_BUKA }, (_, i) => JAM_BUKA + i);
const DURASI_OPTIONS = [1, 2, 3, 4];

const LANGKAH = [
  { no: "01", judul: "Pilih meja", teks: "Lihat meja yang kosong, lalu pilih yang kamu mau.", warna: "orange" },
  { no: "02", judul: "Isi booking", teks: "Nama panggilan, tanggal, jam mulai, dan durasi bermain.", warna: "aqua" },
  { no: "03", judul: "Datang & main", teks: "Tunjukkan kode ke staf. Pembayaran dilakukan di kasir.", warna: "green" },
];

/* ---------------- ELEMEN DEKORASI ---------------- */
/* Bola billiard dari CSS murni (tidak butuh gambar) */
function Ball({ n, color, size = 56, className = "", style }) {
  return (
    <span className={`ball ${className}`} style={{ "--c": color, "--s": `${size}px`, ...style }} aria-hidden="true">
      <b>{n}</b>
    </span>
  );
}

function Hero({ eyebrow, title, accent, sub, pill, tone, stamp }) {
  return (
    <section className="bhero">
      <div className="container bhero__grid">
        <div className="bhero__text">
          <p className="eyebrow">{eyebrow}</p>
          <h1>
            {title} <em>{accent}</em>
          </h1>
          <p className="bhero__sub">{sub}</p>

          <div className="bhero__meta">
            <span className={`pill pill--${tone}`}><i />{pill}</span>
            {stamp && <span className="bhero__stamp">Diperbarui • {stamp}</span>}
          </div>

          <ul className="facts">
            <li><b>3</b><span>meja billiard</span></li>
            <li><b>10.00–24.00</b><span>buka setiap hari</span></li>
            <li><b>1 jam</b><span>= 1 stempel</span></li>
          </ul>
        </div>

        <div className="bhero__visual">
          <div className="bhero__photo">
            <img src={IMG.hero} alt="Suasana main billiard di Tera" onError={hideBroken} />
          </div>
          <Ball n="8" color="#14181a" size={74} className="ball--a" />
          <Ball n="5" color="#ee7a42" size={52} className="ball--b" />
          <Ball n="2" color="#3cc4df" size={40} className="ball--c" />
          <div className="bhero__sticker" aria-hidden="true"><span>Rack<br />'em<br />up!</span></div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- HALAMAN BILLIARD ---------------- */
/* ---------------- PAPAN SKOR MINGGUAN (EX-7) ---------------- */
function Scoreboard() {
  const [papan, setPapan] = useState(null);
  const [err, setErr] = useState("");
  const [nama, setNama] = useState("");
  const [skor, setSkor] = useState("");
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState("");

  const muat = useCallback(async () => {
    try { setPapan((await getWeeklyScores()).papan); setErr(""); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  async function kirim(e) {
    e.preventDefault();
    if (busy) return;
    if (!nama.trim()) return setErr("Isi nama panggilan dulu ya.");
    if (skor === "" || Number.isNaN(Number(skor))) return setErr("Skor harus berupa angka.");
    setBusy(true); setErr(""); setOk("");
    try {
      await postScore({ nama: nama.trim(), skor: Number(skor) });
      setOk("Skor tercatat!"); setSkor("");
      await muat();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel rise" style={{ marginTop: 26 }} aria-labelledby="skor-judul">
      <h2 id="skor-judul">Papan skor mingguan</h2>
      <p className="hint">Catat hasil mainmu dengan nama panggilan. Papan skor di-reset tiap Senin. Jangan pakai data pribadi.</p>
      <form onSubmit={kirim} noValidate>
        <div className="fgrid">
          <label className="field"><span>Nama panggilan</span><input type="text" maxLength={30} value={nama} onChange={(e) => { setNama(e.target.value); setErr(""); }} /></label>
          <label className="field"><span>Skor</span><input type="number" inputMode="numeric" min="0" max="9999" value={skor} onChange={(e) => { setSkor(e.target.value); setErr(""); }} /></label>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        {ok && <p className="hint" role="status">{ok}</p>}
        <button type="submit" className="btn btn--dark" disabled={busy}>{busy ? "Mengirim…" : "Catat skor"}</button>
      </form>
      {papan && (papan.length === 0 ? <p className="hint" style={{ marginTop: 14 }}>Belum ada skor minggu ini. Jadilah yang pertama!</p> : (
        <ol style={{ listStyle: "none", padding: 0, margin: "16px 0 0", display: "grid", gap: 8 }}>
          {papan.map((p) => (
            <li key={p.nama} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderTop: "1px solid #e6dcc8", paddingTop: 8 }}>
              <span><b>{p.peringkat}.</b> {p.nama}</span><b>{p.skor}</b>
            </li>
          ))}
        </ol>
      ))}
    </section>
  );
}

function Billiard() {
  const [view, setView] = useState(() => (window.location.hash === "#antrean" ? "waiting" : "booking"));

  const { tables: TABLES, loading: tablesLoading, error: tablesError } = useLiveTables();

  /* --- booking --- */
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState({ nama: "", tanggal: todayISO(), mulai: 14, durasi: 1 });
  const [error, setError] = useState("");
  const [booked, setBooked] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  /* --- waiting list --- */
  const [wForm, setWForm] = useState({ nama: "", pref: "any", durasi: 1 });
  const [wError, setWError] = useState("");
  const [ticket, setTicket] = useState(null); // respons GET /queue/:kode
  const [wSubmitting, setWSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const now = new Date();
  const stamp = `${tgl(todayISO())}, ${pad(now.getHours())}.${pad(now.getMinutes())}`;
  const jumlahKosong = TABLES.filter((t) => t.status === "kosong").length;
  const semuaPenuh = TABLES.length > 0 && jumlahKosong === 0;

  /* pilih meja kosong pertama bila belum ada pilihan / pilihan sudah tidak kosong */
  useEffect(() => {
    const stillFree = TABLES.some((t) => t.id === selectedId && t.status === "kosong");
    if (!stillFree) {
      const first = TABLES.find((t) => t.status === "kosong");
      setSelectedId(first ? first.id : null);
    }
  }, [TABLES, selectedId]);

  /* tiket antrean: pulihkan dari sesi browser, lalu perbarui otomatis tiap 10 detik */
  const refreshTicket = useCallback(async (code) => {
    try {
      const st = await getQueueEntry(code);
      setTicket(st);
      if (st.status !== "menunggu" && st.status !== "dipanggil") {
        try { sessionStorage.removeItem("tera_queue"); } catch { /* abaikan */ }
      }
      return st;
    } catch (e) {
      if (e.status === 404) {
        try { sessionStorage.removeItem("tera_queue"); } catch { /* abaikan */ }
        setTicket(null);
      }
      throw e;
    }
  }, []);

  useEffect(() => {
    let saved = null;
    try { saved = sessionStorage.getItem("tera_queue"); } catch { /* abaikan */ }
    if (saved) refreshTicket(saved).catch(() => {});
  }, [refreshTicket]);

  const ticketCode = ticket && (ticket.status === "menunggu" || ticket.status === "dipanggil") ? ticket.kode : null;
  useEffect(() => {
    if (!ticketCode) return undefined;
    const id = setInterval(() => refreshTicket(ticketCode).catch(() => {}), 10000);
    return () => clearInterval(id);
  }, [ticketCode, refreshTicket]);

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

  async function submitBooking(e) {
    e.preventDefault();
    if (submitting) return;
    if (!form.nama.trim()) return setError("Isi nama panggilan dulu ya.");
    if (lewatTutup) return setError(`Sesi melewati jam tutup (${jam(JAM_TUTUP % 24)}). Kurangi durasi atau pilih jam lebih awal.`);
    setSubmitting(true);
    setError("");
    try {
      const res = await createBooking({
        mejaId: selectedId,
        nama: form.nama.trim(),
        tanggal: form.tanggal,
        mulai: Number(form.mulai),
        durasi: Number(form.durasi),
      });
      setBooked(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function submitWaiting(e) {
    e.preventDefault();
    if (wSubmitting) return;
    if (!wForm.nama.trim()) return setWError("Isi nama panggilan dulu ya.");
    setWSubmitting(true);
    setWError("");
    try {
      const st = await joinQueue({
        nama: wForm.nama.trim(),
        pref: wForm.pref === "any" ? "any" : Number(wForm.pref),
        durasi: Number(wForm.durasi),
      });
      setTicket(st);
      try { sessionStorage.setItem("tera_queue", st.kode); } catch { /* abaikan */ }
    } catch (err) {
      setWError(err.message);
    } finally {
      setWSubmitting(false);
    }
  }

  async function refreshStatus() {
    if (!ticket) return;
    setRefreshing(true);
    try {
      await refreshTicket(ticket.kode);
      setWError("");
    } catch (err) {
      setWError(err.message);
    } finally {
      setRefreshing(false);
    }
  }

  async function cancelTicket() {
    if (!ticket) return;
    try {
      await leaveQueue(ticket.kode);
      try { sessionStorage.removeItem("tera_queue"); } catch { /* abaikan */ }
      setTicket(null);
      setWError("");
    } catch (err) {
      setWError(err.message);
    }
  }

  const ahead = ticket && ticket.ahead !== null && ticket.ahead !== undefined ? ticket.ahead : 0;
  const tk = ticket || { kode: "A---", nama: "", pref: "any", durasi: 1 };
  const tkPref = tk.pref === "any" ? "meja mana saja" : (TABLES.find((t) => String(t.id) === String(tk.pref)) || {}).nama || `Meja ${tk.pref}`;
  const ticketActive = ticket && (ticket.status === "menunggu" || ticket.status === "dipanggil");
  const ticketDone = ticket && !ticketActive;

  return (
    <>
      <style>{css}</style>
      <Navbar />

      <main className="bpage">
        {/* ==================== VIEW: BOOKING ==================== */}
        {view === "booking" && (
          <>
            <Hero
              eyebrow="Billiard / Cek meja & booking"
              title="Pilih meja."
              accent="Siapkan permainanmu."
              sub="Status diperbarui oleh staf. Booking untuk meja kosong; daftar tunggu saat semua meja penuh."
              pill={tablesLoading ? "Memuat status meja…" : tablesError ? "Status meja belum bisa dimuat" : jumlahKosong > 0 ? `${jumlahKosong} dari ${TABLES.length} meja kosong sekarang` : "Semua meja sedang terpakai"}
              tone={!tablesLoading && !tablesError && jumlahKosong > 0 ? "ok" : "busy"}
              stamp={stamp}
            />

            <div className="container bbody">
              {/* kartu meja */}
              {tablesError && <p className="error" role="alert">{tablesError}</p>}
              {tablesLoading && <p className="muted">Memuat status meja…</p>}
              <div className="tgrid">
                {TABLES.map((t, i) => {
                  const free = t.status === "kosong";
                  const chosen = selectedId === t.id;
                  return (
                    <article
                      key={t.id}
                      className={`tcard tcard--${t.status} ${chosen ? "is-chosen" : ""} rise`}
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      <div className="tcard__media">
                        <img src={IMG.meja[t.id]} alt={t.nama} loading="lazy" onError={hideBroken} />
                        <span className="tcard__no">{pad(t.id)}</span>
                        <span className={`badge badge--${t.status}`}>{STATUS_LABEL[t.status]}</span>
                        {chosen && <span className="tcard__chosen">Dipilih ✓</span>}
                      </div>
                      <div className="tcard__body">
                        <h2>{t.nama}</h2>
                        <p className="tcard__price">
                          <strong>{rp(t.siang)}</strong>
                          <span>/ jam • tarif siang</span>
                        </p>
                        <p className="tcard__night">Malam {rp(t.malam)} / jam</p>
                        <p className="tcard__info">{t.info}</p>
                        {free ? (
                          <button
                            type="button"
                            className={`btn btn--block ${chosen ? "btn--orange" : "btn--dark"}`}
                            onClick={() => { setSelectedId(t.id); setBooked(null); }}
                          >
                            {chosen ? `Pilih ${t.nama} ✓` : `Pilih ${t.nama}`}
                          </button>
                        ) : (
                          <button type="button" className="btn btn--soft btn--block" disabled>{t.status === "antrean" ? "Ditahan untuk antrean" : "Sedang digunakan"}</button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* form + ringkasan */}
              {table ? (
                <div className="bgrid">
                  <section className="panel panel--form">
                    <h2>Booking {table.nama}</h2>
                    <ol className="steps">
                      <li className="on">01 Pilih meja</li>
                      <li className="on">02 Isi booking</li>
                      <li className={booked ? "on" : ""}>03 Simpan kode</li>
                    </ol>

                    {booked ? (
                      <div className="done">
                        <p className="eyebrow eyebrow--dark">Booking berhasil</p>
                        <div className="done__code">{booked.kode}</div>
                        <p>
                          Atas nama <strong>{booked.nama}</strong> · {booked.meja} · {tgl(booked.tanggal)} · {jam(booked.mulai)}–{jam(booked.selesai % 24)} · {rp(booked.total)}
                        </p>
                        <p className="muted">Simpan kode ini dan tunjukkan ke staf saat tiba. Pembayaran dilakukan di kasir.</p>
                        <button type="button" className="btn btn--soft" onClick={() => setBooked(null)}>Buat booking lain</button>
                      </div>
                    ) : (
                      <form onSubmit={submitBooking} noValidate>
                        <div className="fgrid">
                          <label className="field">
                            <span>Nama panggilan</span>
                            <input type="text" placeholder="Nama panggilan" value={form.nama} onChange={(e) => setF("nama", e.target.value)} />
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
                        <p className="hint">Nama panggilan digunakan staf untuk memanggil giliranmu. Booking tidak mengubah status meja; staf yang memperbarui saat kamu tiba.</p>
                        {error && <p className="error" role="alert">{error}</p>}
                        <button type="submit" className="btn btn--dark btn--block" disabled={submitting}>{submitting ? "Memproses…" : "Buat booking ↗"}</button>
                      </form>
                    )}
                  </section>

                  <aside className="panel panel--mint">
                    <Ball n="8" color="#14181a" size={46} className="ball--corner" />
                    <h2>Ringkasan booking</h2>
                    <p className="sum__top">
                      <strong>{table.nama}</strong>
                      <span className={`tag ${malam ? "tag--night" : "tag--day"}`}>Tarif {malam ? "malam" : "siang"}</span>
                    </p>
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
                !tablesLoading && (
                  <div className="panel full-note">
                    <h2>{tablesError ? "Status meja belum bisa dimuat" : "Semua meja sedang terpakai"}</h2>
                    <p className="muted">{tablesError ? "Periksa koneksi lalu muat ulang halaman." : "Masuk daftar tunggu supaya giliranmu aman."}</p>
                  </div>
                )
              )}

              {/* cara main */}
              <Scoreboard />

              {/* alternatif: tanya langsung via WhatsApp */}
              <section id="booking-wa" className="wabook rise">
                <div className="wabook__text">
                  <h2>Lebih suka tanya langsung?</h2>
                  <p>Hubungi tim Tera lewat WhatsApp untuk menanyakan ketersediaan atau mengubah jadwal booking.</p>
                  <p className="wabook__num">
                    {table ? <span className="wabook__pick">{table.nama} dipilih</span> : null}
                    WhatsApp {WA_DISPLAY}
                  </p>
                </div>
                <a
                  className="btn btn--dark"
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(table ? `Halo Tera, saya ingin menanyakan ${table.nama}. Apakah masih tersedia?` : "Halo Tera, saya ingin menanyakan ketersediaan meja billiard.")}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Hubungi Tera via WhatsApp ${WA_DISPLAY}`}
                >
                  Tanya via WhatsApp ↗
                </a>
              </section>

              <div className="howto">
                {LANGKAH.map((l) => (
                  <div key={l.no} className={`howto__item howto__item--${l.warna}`}>
                    <span className="howto__no">{l.no}</span>
                    <div>
                      <h3>{l.judul}</h3>
                      <p>{l.teks}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* stempel */}
              <section className="stamps">
                <div className="stamps__text">
                  <p className="eyebrow">Main lagi, untung lagi.</p>
                  <h3>Setiap jam, satu stempel.</h3>
                  <p>Main minimal 1 jam = 1 stempel. Kumpulkan 10 stempel untuk gratis main 1 jam.</p>
                  <div className="stampgrid" aria-label="Contoh kartu stempel, 3 dari 10 terkumpul">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className={`stamp ${i < 3 ? "stamp--on" : ""} ${i === 9 ? "stamp--gift" : ""}`}>
                        {i === 9 ? "Gratis" : i + 1}
                      </span>
                    ))}
                  </div>
                  <small>Contoh kartu: 3 dari 10 stempel terkumpul</small>
                </div>
                <div className="stamps__photo">
                  <img src={IMG.stempel} alt="Main billiard bersama teman" loading="lazy" onError={hideBroken} />
                </div>
              </section>

              <button type="button" className="textlink" onClick={() => go("waiting")}>
                Semua meja penuh? Masuk daftar tunggu ↗
              </button>
            </div>
          </>
        )}

        {/* ==================== VIEW: DAFTAR TUNGGU ==================== */}
        {view === "waiting" && (
          <>
            <Hero
              eyebrow="Billiard / Waiting list"
              title="Meja penuh?"
              accent="Amankan giliranmu."
              sub="Masuk daftar tunggu, simpan kode antrean, lalu pantau giliranmu di halaman ini."
              pill={semuaPenuh ? "Semua meja sedang terpakai" : jumlahKosong > 0 ? `${jumlahKosong} meja kosong — booking langsung` : "Memuat status meja…"}
              tone={jumlahKosong > 0 ? "ok" : "busy"}
            />

            <div className="container bbody">
              <div className="alert rise">
                <div className="alert__main">
                  <h3>{semuaPenuh ? "Semua meja sedang terpakai" : "Status meja saat ini"}</h3>
                  <ul className="alert__list">
                    {TABLES.map((t) => <li key={t.id}>{t.nama} • {STATUS_LABEL[t.status]}</li>)}
                  </ul>
                </div>
                <span>Status langsung dari staf</span>
              </div>

              <div className="wgrid">
                <section className="panel panel--form rise" style={{ animationDelay: "80ms" }}>
                  <h2>Daftar antrean</h2>
                  <form onSubmit={submitWaiting} noValidate>
                    <label className="field">
                      <span>Nama panggilan</span>
                      <input
                        type="text"
                        placeholder="Nama panggilan"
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
                    <button type="submit" className="btn btn--dark btn--block" disabled={wSubmitting || !!ticketActive}>{wSubmitting ? "Memproses…" : ticketActive ? "Kamu sudah terdaftar" : "Masuk daftar tunggu ↗"}</button>
                    <p className="hint">Tidak ada pembayaran online. Bayar saat di kasir.</p>
                  </form>
                </section>

                <aside className="ticket rise" style={{ animationDelay: "160ms" }} aria-live="polite">
                  <Ball n="8" color="#14181a" size={64} className="ball--ticket" />
                  <p className="eyebrow">{ticket ? "Tiket antreanmu" : "Tiket muncul setelah mendaftar"}</p>
                  <div className="ticket__code">{tk.kode}</div>

                  {ticketActive && (
                    <div className="queue" aria-hidden="true">
                      {Array.from({ length: ahead }, (_, i) => <span key={i} className="queue__dot" />)}
                      <span className="queue__dot queue__dot--me">Kamu</span>
                    </div>
                  )}

                  {ticket && ticket.status === "dipanggil" ? (
                    <>
                      <h3>Giliranmu tiba!</h3>
                      <p>
                        Datang ke kasir untuk {ticket.mejaId ? `Meja ${pad(ticket.mejaId)}` : "mejamu"}
                        {ticket.batasDatang ? ` sebelum ${pad(new Date(ticket.batasDatang).getHours())}.${pad(new Date(ticket.batasDatang).getMinutes())}` : " dalam 10 menit"}, atas nama {tk.nama}.
                      </p>
                    </>
                  ) : ticketDone ? (
                    <>
                      <h3>{ticket.status === "selesai" ? "Sesi dimulai" : "Antrean berakhir"}</h3>
                      <p>{ticket.status === "terlewat" ? "Giliranmu terlewat karena melebihi toleransi 10 menit. Silakan daftar lagi." : ticket.status === "dibatalkan" ? "Antrean dibatalkan." : "Selamat bermain!"}</p>
                    </>
                  ) : ticket ? (
                    <>
                      <h3>Menunggu giliran</h3>
                      <p>
                        Urutan ke-{ticket.urutan} &nbsp;•&nbsp; {ahead} antrean di depanmu<br />
                        {typeof ticket.estimasiMenit === "number" ? <>Estimasi tunggu sekitar {ticket.estimasiMenit} menit<br /></> : null}
                        Preferensi: {tkPref} / Durasi: {tk.durasi} jam
                      </p>
                    </>
                  ) : (
                    <>
                      <h3>Belum terdaftar</h3>
                      <p>Isi formulir di samping untuk mendapat kode antrean dan melihat urutanmu.</p>
                    </>
                  )}
                  {ticket && <p className="ticket__name">Atas nama {tk.nama}</p>}
                  <div className="ticket__foot">
                    <p>Simpan kode ini. Estimasi berubah sesuai durasi sesi dan pembaruan dari staf; halaman ini memperbarui otomatis.</p>
                    <button type="button" className="ticket__refresh" onClick={refreshStatus} disabled={!ticket}>
                      Perbarui status <i className={refreshing ? "spin" : ""}>↻</i>
                    </button>
                    {ticketActive && (
                      <button type="button" className="ticket__refresh" onClick={cancelTicket}>Batalkan antrean</button>
                    )}
                  </div>
                </aside>
              </div>

              <div className="tolerance rise" style={{ animationDelay: "240ms" }}>
                <div className="tolerance__ring" aria-label="10 menit"><b>10</b><span>menit</span></div>
                <div>
                  <h3>Waktu toleransi saat giliran tiba</h3>
                  <p>
                    Datang dan konfirmasi ke staf maksimal 10 menit setelah dipanggil. Jika terlambat, giliran dapat diberikan kepada antrean berikutnya. Pantau halaman ini; status diperbarui otomatis.
                  </p>
                </div>
              </div>
              <button type="button" className="textlink" onClick={() => go("booking")}>
                ← Kembali cek meja & booking
              </button>
            </div>
          </>
        )}
      </main>

      <Footer />
    </>
  );
}

export default Billiard;
