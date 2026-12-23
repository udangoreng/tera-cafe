import { useState, useEffect } from "react";
import { Link, useNavigate, useParams, useLocation, useSearchParams } from "react-router-dom";
import { AdminLayout } from "./dashboard";
import { getAdminBookings, getTables, createAdminBooking, rescheduleAdminBooking, cancelAdminBooking } from "../../services/api";

/* ============================================================
   BOOKING ADMIN TERA — 3 halaman dalam satu file
     /dashboard/booking          → Jadwal booking (daftar)   [default export]
     /dashboard/booking/baru     → Tambah booking             [BookingBaru]
     /dashboard/booking/:kode    → Detail booking             [BookingDetail]
   Sidebar, header, footer dipakai dari AdminLayout (dashboard.jsx).

   Data dari back-end Express (GET/POST/PATCH/DELETE /staff/bookings).
   Bagian "DATA" di bawah menyimpan salinan jadwal di memori, dimuat
   ulang tiap 15 detik dan setelah setiap perubahan.

   Aturan jam (ubah di sini bila perlu):
   - Buka 10.00 – 24.00, slot per 1 jam
   - Maksimal MAX_JAM jam per booking
   - Satu meja, satu sesi: jam yang bentrok tidak bisa dipilih
   ============================================================ */

const BUKA = 10;
const TUTUP = 24;
const MAX_JAM = 3;

/* ---------------- CSS khusus halaman Booking ---------------- */
const css = `
.pill--selesai { background: #ece9dc; color: #4b5a54; }
.bk-ctl { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pillctl { height: 44px; border: 1px solid var(--line); background: #fff; border-radius: 99px; padding: 0 16px; font-weight: 700; font-size: .84rem; color: var(--green); }
select.pillctl { appearance: none; padding-right: 34px; cursor: pointer; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 14px center; }
.pillctl:focus-visible { outline-offset: 2px; }
.bbtn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 22px; border-radius: 99px; border: 1px solid var(--line); background: #fff; color: var(--green); font-weight: 700; font-size: .86rem; transition: background .2s, border-color .2s, transform .2s; }
.bbtn:hover:not(:disabled) { border-color: var(--green); }
.bbtn--primary { background: var(--green-soft); border-color: var(--green-soft); color: #fff; }
.bbtn--primary:hover:not(:disabled) { background: var(--green); border-color: var(--green); }
.bbtn--sm { min-height: 40px; padding: 0 20px; font-weight: 500; }
.bbtn:disabled { opacity: .5; cursor: not-allowed; }

.flash { background: #d8f0dc; color: #1c6b36; border-radius: 14px; padding: 12px 18px; font-size: .88rem; font-weight: 700; animation: slidein .25s ease; }
.alert { background: #fde0d0; color: #8d3d14; border-radius: 12px; padding: 12px 16px; font-size: .86rem; font-weight: 500; }

/* ---------- KPI ---------- */
.bk-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.bk-kpi { padding: 22px 24px; }
.bk-kpi b { font-size: 1rem; color: var(--green); }
.bk-kpi__row { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
.bk-kpi__num { font-size: 2.4rem; font-weight: 700; letter-spacing: -.03em; color: var(--green); line-height: 1.05; font-variant-numeric: tabular-nums; }

/* ---------- Tabel jadwal ---------- */
.btbl { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: .88rem; }
.btbl th { text-align: left; font-size: .76rem; font-weight: 700; color: #34453f; padding: 8px 12px 12px 0; border-bottom: 1px solid #e3dccb; }
.btbl td { padding: 15px 12px 15px 0; border-bottom: 1px solid #ebe5d6; vertical-align: middle; }
.btbl td:first-child { font-weight: 700; color: var(--green); }
.btbl .col-aksi { text-align: right; padding-right: 0; }
.btbl-foot { font-size: .76rem; color: var(--muted); margin-top: 14px; }
.pill--dibatalkan { background: #ece9dc; color: #7a4b3a; text-decoration: line-through; }

/* ---------- Urutan sesi ---------- */
.srows { display: grid; gap: 12px; margin-top: 16px; }
.srow { display: grid; grid-template-columns: 150px minmax(0, 1fr) auto; align-items: center; gap: 14px; background: #f3eee3; border-radius: 14px; padding: 16px 20px; }
.srow > b { font-size: 1rem; color: var(--green); font-variant-numeric: tabular-nums; }
.srow strong { display: block; font-size: .98rem; color: var(--green); }
.srow small { display: block; font-size: .82rem; color: var(--muted); }

/* ---------- Detail & tambah ---------- */
.split { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 20px; align-items: start; }
.fgrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 24px; margin-top: 22px; }
.fld { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.fld--full { grid-column: 1 / -1; }
.fld > span, .fld > label { font-size: .88rem; font-weight: 700; color: var(--green); }
.fld input, .fld select { height: 52px; border: 1px solid var(--line); border-radius: 14px; background: #fff; padding: 0 18px; font-size: .94rem; color: var(--ink); width: 100%; min-width: 0; }
.fld input[readonly], .fld input:disabled { color: #5d6b66; background: #fff; }
.fld select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%2310302a'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 18px center; padding-right: 40px; cursor: pointer; }
.fld input:focus, .fld select:focus { outline: none; border-color: var(--green); box-shadow: 0 0 0 3px rgba(16,48,42,.08); }
.divider { border: 0; border-top: 1px solid #e3dccb; margin: 22px 0; }
.card__datehead { margin-top: 10px; padding-bottom: 18px; border-bottom: 1px solid #e3dccb; font-size: .95rem; color: var(--muted); }
.acts { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-top: 22px; padding-top: 22px; border-top: 1px solid #e3dccb; }
.acts__note { margin-right: auto; font-size: .88rem; color: var(--muted); }
.confirm { margin-top: 18px; background: #fbe4d3; border-radius: 14px; padding: 16px 18px; }
.confirm p { font-size: .9rem; color: #6f3a1c; margin-bottom: 12px; }
.confirm .acts { margin: 0; padding: 0; border: 0; }
.side-info { background: #e8ede4; border-radius: 22px; padding: 28px; }
.side-info small { display: block; font-size: .78rem; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: .02em; }
.side-info h3 { font-size: 1.5rem; font-weight: 700; letter-spacing: -.015em; color: var(--green); line-height: 1.2; margin: 18px 0 12px; }
.side-info p { color: var(--muted); font-size: .94rem; line-height: 1.6; }
.back { align-self: flex-start; }

/* ---------- Pemilih jam (10.00 – 24.00) ---------- */
.jbox { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.jbox output { font-size: 1.1rem; font-weight: 700; color: var(--green); font-variant-numeric: tabular-nums; }
.jgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; margin-top: 10px; }
.jcell { border: 1.5px solid #ddd2bb; background: #fff; border-radius: 12px; padding: 9px 4px 8px; text-align: center; transition: background .15s, border-color .15s, transform .15s; }
.jcell b { display: block; font-size: .94rem; color: var(--green); font-variant-numeric: tabular-nums; line-height: 1.2; }
.jcell small { display: block; font-size: .64rem; letter-spacing: .06em; text-transform: uppercase; font-weight: 700; color: #6c7a74; margin-top: 2px; }
.jcell:hover:not(:disabled):not(.is-sel) { border-color: var(--green); transform: translateY(-1px); }
.jcell.is-sel { background: var(--green); border-color: var(--green); }
.jcell.is-sel b { color: #fff; } .jcell.is-sel small { color: #cfe0d8; }
.jcell:disabled { cursor: not-allowed; }
.jcell.is-booking { background: #fde0d0; border-color: #fde0d0; } .jcell.is-booking b, .jcell.is-booking small { color: #a04412; }
.jcell.is-dipakai { background: #f6d3bf; border-color: #f6d3bf; } .jcell.is-dipakai b, .jcell.is-dipakai small { color: #8d3d14; }
.jcell.is-lewat { background: #efece2; border-color: #efece2; } .jcell.is-lewat b, .jcell.is-lewat small { color: #9aa39e; }
.jhint { font-size: .8rem; color: var(--muted); margin-top: 10px; }
.jlegend { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 10px; font-size: .72rem; color: var(--muted); }
.jlegend i { display: inline-block; width: 11px; height: 11px; border-radius: 4px; margin-right: 6px; vertical-align: -1px; border: 1.5px solid #ddd2bb; background: #fff; }
.jlegend .l-sel { background: var(--green); border-color: var(--green); }
.jlegend .l-booking { background: #fde0d0; border-color: #fde0d0; }
.jlegend .l-dipakai { background: #f6d3bf; border-color: #f6d3bf; }
.jlegend .l-lewat { background: #efece2; border-color: #efece2; }

@media (max-width: 1100px) {
  .split { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .bk-kpis { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .bk-kpi { padding: 18px 20px; }
  .fgrid { grid-template-columns: minmax(0, 1fr); }
  .srow { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; padding: 14px 16px; }
  .srow > b { grid-column: 1 / -1; }
  .side-info { padding: 22px; }
  .acts .bbtn { flex: 1 1 auto; }
  .acts__note { flex: 1 1 100%; }
  .bk-ctl { width: 100%; }
  .bk-ctl .pillctl { flex: 1 1 140px; }
  .bk-ctl .bbtn { flex: 1 1 100%; }

  .btbl thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .btbl, .btbl tbody { display: block; }
  .btbl tr { display: grid; grid-template-columns: 1fr auto; gap: 3px 12px; padding: 14px 0; border-bottom: 1px solid #ebe5d6; }
  .btbl td { display: block; padding: 0; border: 0; font-size: .86rem; }
  .btbl td:nth-child(1) { grid-column: 1; grid-row: 1; font-size: .98rem; }
  .btbl td:nth-child(5) { grid-column: 2; grid-row: 1; justify-self: end; }
  .btbl td:nth-child(2) { grid-column: 1 / -1; grid-row: 2; }
  .btbl td:nth-child(3), .btbl td:nth-child(4) { grid-column: 1 / -1; color: var(--muted); font-size: .8rem; }
  .btbl td:nth-child(4)::before { content: "Jadwal: "; }
  .btbl td.col-aksi { grid-column: 1 / -1; text-align: left; margin-top: 8px; }
  .btbl td.col-aksi .bbtn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) { .flash, .jcell { animation: none; transition: none; } }
`;
const Gaya = () => <style>{css}</style>;

/* ============================================================
   HELPER
   ============================================================ */
const pad = (n) => String(n).padStart(2, "0");
const jam = (h) => `${pad(Math.floor(h))}.${h % 1 ? "30" : "00"}`;
const rentangJam = (b) => `${jam(b.mulai)}–${jam(b.selesai)}`;
const WIB = "Asia/Jakarta";
const hariIni = () => new Intl.DateTimeFormat("en-CA", { timeZone: WIB }).format(new Date());
const jamSekarang = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: WIB, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
const dariYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const tglPanjang = (s) => dariYmd(s).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const tglSingkat = (s) => dariYmd(s).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
const tglMini = (s) => dariYmd(s).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const validYmd = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(dariYmd(s).getTime());
const namaMeja = (n) => `Meja ${pad(n)}`;
const DAFTAR_MEJA = [1, 2, 3];
const LABEL = { terjadwal: "Terjadwal", dibatalkan: "Dibatalkan", selesai: "Selesai" };
const rentang = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);

/* ============================================================
   DATA (dari API back-end)
   ============================================================ */
const STATUS_UI = { aktif: "terjadwal", dibatalkan: "dibatalkan", selesai: "selesai" };
const dariApi = (b) => ({ kode: b.kode, nama: b.nama, meja: b.mejaId, tanggal: b.tanggal, mulai: b.mulai, selesai: b.selesai, status: STATUS_UI[b.status] || b.status });

let store = [];
let SESI = []; // sesi yang sedang berjalan hari ini (dari status meja)
let state = { loaded: false, error: "" };
const pendengar = new Set();
const sebar = () => pendengar.forEach((f) => f());

/* Sesi berjalan: meja terpakai/ditahan, dari jam sekarang sampai perkiraan selesai (atau 1 jam bila belum diisi staf) */
function sesiDariMeja(tables) {
  const now = jamSekarang();
  return tables.filter((t) => t.status !== "kosong").map((t) => {
    let selesai = now + 1;
    if (t.estimasiSelesai) {
      const d = new Date(t.estimasiSelesai);
      const hm = new Intl.DateTimeFormat("en-GB", { timeZone: WIB, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number);
      const h = hm[0] + (hm[1] >= 30 ? 0.5 : 0) + (hm[1] > 0 && hm[1] < 30 ? 0.5 : 0);
      if (h > now) selesai = Math.min(h, 24);
    }
    return { meja: t.id, mulai: now, selesai };
  });
}

export async function muatBookings() {
  try {
    const [rows, tables] = await Promise.all([getAdminBookings(), getTables()]);
    store = rows.map(dariApi);
    SESI = sesiDariMeja(tables);
    state = { loaded: true, error: "" };
  } catch (e) {
    state = { ...state, error: e.message };
  }
  sebar();
}

function useBookings() {
  const [, paksa] = useState(0);
  useEffect(() => {
    const f = () => paksa((n) => n + 1);
    pendengar.add(f);
    muatBookings();
    const id = setInterval(muatBookings, 15000);
    return () => { pendengar.delete(f); clearInterval(id); };
  }, []);
  return store;
}

/* Perubahan dikirim ke server; error (bentrok, jam lewat, dll) dilempar ke komponen */
async function tambahBooking(b) {
  const r = await createAdminBooking({ mejaId: b.meja, nama: b.nama, tanggal: b.tanggal, mulai: b.mulai, durasi: b.selesai - b.mulai });
  await muatBookings();
  return r;
}
async function ubahJadwal(kode, b) {
  await rescheduleAdminBooking(kode, { mejaId: b.meja, tanggal: b.tanggal, mulai: b.mulai, durasi: b.selesai - b.mulai });
  await muatBookings();
}
async function batalkanBooking(kode) {
  await cancelAdminBooking(kode);
  await muatBookings();
}

/* Status satu slot jam: kosong | booking | dipakai | lewat */
function statusJam(h, { meja, tanggal, kecuali }) {
  if (tanggal === hariIni()) {
    if (h < jamSekarang()) return "lewat";
    if (SESI.some((s) => s.meja === meja && h < s.selesai && h + 1 > s.mulai)) return "dipakai";
  }
  const bentrok = store.some((b) => b.status === "terjadwal" && b.kode !== kecuali && b.meja === meja && b.tanggal === tanggal && h < b.selesai && h + 1 > b.mulai);
  return bentrok ? "booking" : "kosong";
}

/* Validasi bersama untuk tambah & ubah jadwal. Mengembalikan teks error atau "" */
function cekJadwal({ meja, tanggal, pilih, kecuali }) {
  if (!validYmd(tanggal)) return "Tanggal tidak valid.";
  if (tanggal < hariIni()) return "Tanggal tidak boleh sebelum hari ini.";
  if (!DAFTAR_MEJA.includes(meja)) return "Pilih meja yang tersedia.";
  if (!pilih) return "Pilih jam reservasi terlebih dahulu.";
  if (pilih.mulai < BUKA || pilih.selesai > TUTUP) return `Jam reservasi hanya antara ${jam(BUKA)} dan ${jam(TUTUP)}.`;
  if (pilih.selesai - pilih.mulai > MAX_JAM) return `Maksimal ${MAX_JAM} jam per booking.`;
  const bad = rentang(pilih.mulai, pilih.selesai).find((h) => statusJam(h, { meja, tanggal, kecuali }) !== "kosong");
  if (bad !== undefined) {
    const st = statusJam(bad, { meja, tanggal, kecuali });
    const alasan = { lewat: "sudah lewat", dipakai: "sedang dipakai", booking: "sudah dibooking" }[st];
    return `Slot ${jam(bad)}–${jam(bad + 1)} ${alasan} di ${namaMeja(meja)}.`;
  }
  return "";
}

/* ============================================================
   KOMPONEN: pemilih jam
   Cara pakai: ketuk jam mulai, lalu ketuk jam berikutnya untuk
   menambah durasi (maks. MAX_JAM). Ketuk lagi untuk membatalkan.
   ============================================================ */
function JamPicker({ value, onChange, meja, tanggal, kecuali }) {
  const ctx = { meja, tanggal, kecuali };
  const slots = rentang(BUKA, TUTUP);

  function klik(h) {
    if (!value) return onChange({ mulai: h, selesai: h + 1 });
    if (h >= value.mulai && h < value.selesai) {
      return onChange(value.selesai - value.mulai === 1 ? null : { mulai: h, selesai: h + 1 });
    }
    const a = Math.min(h, value.mulai);
    const b = Math.max(h + 1, value.selesai);
    const ok = b - a <= MAX_JAM && rentang(a, b).every((x) => statusJam(x, ctx) === "kosong");
    return onChange(ok ? { mulai: a, selesai: b } : { mulai: h, selesai: h + 1 });
  }

  return (
    <div>
      <div className="jbox">
        <output aria-live="polite">{value ? `${jam(value.mulai)}–${jam(value.selesai)}` : "Belum dipilih"}</output>
        {value && <span className="tag">{value.selesai - value.mulai} jam</span>}
      </div>
      <div className="jgrid" role="group" aria-label={`Pilih jam, buka ${jam(BUKA)} sampai ${jam(TUTUP)}`}>
        {slots.map((h) => {
          const st = statusJam(h, ctx);
          const sel = value && h >= value.mulai && h < value.selesai;
          const cls = sel ? "is-sel" : `is-${st}`;
          const teks = sel ? "Dipilih" : { kosong: "Kosong", booking: "Dibooking", dipakai: "Dipakai", lewat: "Lewat" }[st];
          return (
            <button
              key={h} type="button" className={`jcell ${cls}`} disabled={!sel && st !== "kosong"}
              aria-pressed={!!sel} aria-label={`${jam(h)} sampai ${jam(h + 1)}, ${teks}`}
              onClick={() => klik(h)}
            >
              <b>{jam(h)}</b><small>{teks}</small>
            </button>
          );
        })}
      </div>
      <p className="jhint">Ketuk jam mulai, lalu ketuk jam berikutnya untuk menambah durasi (maks. {MAX_JAM} jam). Buka {jam(BUKA)}–{jam(TUTUP)}.</p>
      <div className="jlegend" aria-hidden="true">
        <span><i />Kosong</span><span><i className="l-sel" />Dipilih</span>
        <span><i className="l-booking" />Dibooking</span><span><i className="l-dipakai" />Sedang dipakai</span><span><i className="l-lewat" />Lewat</span>
      </div>
    </div>
  );
}

/* Notifikasi lonceng: booking terdekat */
function notifBooking(list) {
  const now = hariIni();
  const next = list
    .filter((b) => b.status === "terjadwal" && (b.tanggal > now || (b.tanggal === now && b.mulai >= jamSekarang())))
    .sort((a, b) => (a.tanggal + pad(a.mulai)).localeCompare(b.tanggal + pad(b.mulai)))[0];
  return next ? [{ judul: `Booking ${next.kode} pukul ${jam(next.mulai)}`, sub: `${namaMeja(next.meja)} · ${next.nama}` }] : [];
}

/* ============================================================
   HALAMAN 1 — JADWAL BOOKING  (/dashboard/booking)
   ============================================================ */
export default function Booking() {
  const bookings = useBookings();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [tgl, setTgl] = useState(validYmd(loc.state?.tanggal || "") ? loc.state.tanggal : hariIni());
  const [st, setSt] = useState("semua");
  const [q, setQ] = useState((sp.get("q") || "").slice(0, 40));
  const [mejaSesi, setMejaSesi] = useState(1);
  const [flash, setFlash] = useState(loc.state?.flash || "");

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(""), 5000);
    return () => clearTimeout(t);
  }, [flash]);

  const query = q.trim().toLowerCase();
  const hariItu = bookings.filter((b) => b.tanggal === tgl);
  const aktif = hariItu.filter((b) => b.status === "terjadwal");
  const rows = hariItu
    .filter((b) => (st === "semua" || b.status === st) && (!query || b.kode.toLowerCase().includes(query) || b.nama.toLowerCase().includes(query)))
    .sort((a, b) => a.mulai - b.mulai);

  const now = hariIni();
  const berikut = bookings
    .filter((b) => b.status === "terjadwal" && (b.tanggal > now || (b.tanggal === now && b.mulai >= jamSekarang())))
    .sort((a, b) => (a.tanggal + pad(a.mulai)).localeCompare(b.tanggal + pad(b.mulai)))[0];
  const mejaAktif = [...new Set(aktif.map((b) => b.meja))].sort().map(namaMeja).join(", ");

  /* urutan sesi untuk satu meja pada tanggal terpilih */
  const urutan = [];
  if (tgl === now) {
    SESI.filter((s) => s.meja === mejaSesi).forEach((s) =>
      urutan.push({ k: `s${s.mulai}`, waktu: `${jam(s.mulai)}–${jam(s.selesai)}`, judul: "Sesi berjalan", ket: `${namaMeja(mejaSesi)} sedang dipakai.`, pill: "terpakai", label: "Terpakai" })
    );
  }
  aktif.filter((b) => b.meja === mejaSesi).sort((a, b) => a.mulai - b.mulai).forEach((b, i) =>
    urutan.push({ k: b.kode, waktu: rentangJam(b), judul: `${b.kode} · ${b.nama}`, ket: `${i === 0 ? "Reservasi berikutnya" : "Reservasi"} untuk ${namaMeja(mejaSesi)}.`, pill: "terjadwal", label: "Terjadwal" })
  );

  return (
    <AdminLayout judul="Booking" sub="Lihat jadwal reservasi dan kelola konfirmasi booking." q={q} setQ={setQ} placeholder="Cari kode booking" notif={notifBooking(bookings)}>
      <Gaya />
      {flash && <p className="flash" role="status">{flash}</p>}
      {state.error && <p className="alert" role="alert">Jadwal belum bisa dimuat: {state.error}</p>}
      {!state.loaded && !state.error && <p className="empty">Memuat jadwal booking…</p>}

      <section className="bk-kpis" aria-label="Ringkasan booking">
        <article className="card bk-kpi">
          <b>{tgl === now ? "Booking hari ini" : "Booking tanggal ini"}</b>
          <div className="bk-kpi__row"><p className="bk-kpi__num">{hariItu.length}</p><span className="tag">{tglSingkat(tgl)}</span></div>
        </article>
        <article className="card bk-kpi">
          <b>Terjadwal</b>
          <div className="bk-kpi__row"><p className="bk-kpi__num">{aktif.length}</p><span className="tag">{mejaAktif || "Belum ada"}</span></div>
        </article>
        <article className="card bk-kpi">
          <b>Booking berikutnya</b>
          <div className="bk-kpi__row">
            <p className="bk-kpi__num">{berikut ? jam(berikut.mulai) : "–"}</p>
            <span className="tag">{berikut ? `${berikut.kode} · ${namaMeja(berikut.meja)}${berikut.tanggal !== now ? ` · ${tglMini(berikut.tanggal)}` : ""}` : "Belum ada"}</span>
          </div>
        </article>
      </section>

      <section className="card">
        <div className="card__head">
          <div>
            <h2>Jadwal booking</h2>
            <p className="card__sub">Reservasi meja untuk {tglPanjang(tgl)}.</p>
          </div>
          <div className="bk-ctl">
            <input className="pillctl" type="date" value={tgl} onChange={(e) => validYmd(e.target.value) && setTgl(e.target.value)} aria-label="Pilih tanggal" />
            <select className="pillctl" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Filter status">
              <option value="semua">Semua status</option>
              <option value="terjadwal">Terjadwal</option>
              <option value="selesai">Selesai</option>
              <option value="dibatalkan">Dibatalkan</option>
            </select>
            <Link to="/dashboard/booking/baru" className="bbtn bbtn--primary">+ Tambah booking</Link>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="empty">Belum ada booking yang cocok pada tanggal ini.</p>
        ) : (
          <table className="btbl">
            <thead>
              <tr><th>Kode</th><th>Nama pemesan</th><th>Meja</th><th>Jadwal</th><th>Status</th><th className="col-aksi">Aksi</th></tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.kode}>
                  <td>{b.kode}</td>
                  <td>{b.nama}</td>
                  <td>{namaMeja(b.meja)}</td>
                  <td>{rentangJam(b)}</td>
                  <td><span className={`pill pill--${b.status}`}>{LABEL[b.status]}</span></td>
                  <td className="col-aksi"><Link to={`/dashboard/booking/${b.kode}`} className="bbtn bbtn--sm">Lihat detail</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="btbl-foot">Menampilkan {rows.length} booking pada tanggal yang dipilih</p>
      </section>

      <section className="card">
        <h2>Urutan sesi {namaMeja(mejaSesi)}</h2>
        <p className="card__sub">Sesi yang sedang berjalan dan reservasi berikutnya.</p>
        <div className="tabs" role="tablist" aria-label="Pilih meja">
          {DAFTAR_MEJA.map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mejaSesi === m} className={mejaSesi === m ? "on" : ""} onClick={() => setMejaSesi(m)}>{namaMeja(m)}</button>
          ))}
        </div>
        {urutan.length === 0 ? (
          <p className="empty">Belum ada sesi atau reservasi untuk meja ini.</p>
        ) : (
          <div className="srows">
            {urutan.map((u) => (
              <div className="srow" key={u.k}>
                <b>{u.waktu}</b>
                <div><strong>{u.judul}</strong><small>{u.ket}</small></div>
                <span className={`pill pill--${u.pill}`}>{u.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  );
}

/* ============================================================
   HALAMAN 2 — TAMBAH BOOKING  (/dashboard/booking/baru)
   ============================================================ */
export function BookingBaru() {
  const bookings = useBookings();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [nama, setNama] = useState("");
  const [meja, setMeja] = useState(1);
  const [tgl, setTgl] = useState(hariIni());
  const [pilih, setPilih] = useState(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function simpan(e) {
    e.preventDefault();
    if (saving) return undefined;
    const n = nama.trim().slice(0, 60);
    if (n.length < 2) return setErr("Isi nama pemesan (minimal 2 huruf).");
    const msg = cekJadwal({ meja, tanggal: tgl, pilih });
    if (msg) return setErr(msg);
    setSaving(true);
    try {
      const r = await tambahBooking({ nama: n, meja, tanggal: tgl, mulai: pilih.mulai, selesai: pilih.selesai });
      return nav("/dashboard/booking", { state: { flash: `Booking ${r.kode} tersimpan untuk ${namaMeja(meja)}, ${rentangJam(pilih)}.`, tanggal: tgl } });
    } catch (e2) {
      setSaving(false);
      return setErr(e2.message);
    }
  }

  return (
    <AdminLayout
      judul="Tambah booking" sub="Catat reservasi dari WhatsApp atau langsung dari pelanggan."
      q={q} setQ={setQ} onSearch={(v) => nav(`/dashboard/booking?q=${encodeURIComponent(v.trim().slice(0, 40))}`)}
      placeholder="Cari kode booking" notif={notifBooking(bookings)}
    >
      <Gaya />
      <Link to="/dashboard/booking" className="bbtn back">‹ Jadwal booking</Link>
      <div className="split">
        <form className="card" onSubmit={simpan} noValidate>
          <h2>Data reservasi baru</h2>
          <p className="card__datehead">{tglPanjang(hariIni())} · WIB</p>

          <div className="fgrid">
            <div className="fld"><label htmlFor="b-kode">Kode booking</label><input id="b-kode" value="Dibuat otomatis saat disimpan" readOnly /></div>
            <div className="fld">
              <label htmlFor="b-nama">Nama pemesan</label>
              <input id="b-nama" value={nama} maxLength={60} placeholder="Raka · via WhatsApp" onChange={(e) => { setNama(e.target.value); setErr(""); }} autoComplete="off" />
            </div>
            <div className="fld">
              <label htmlFor="b-meja">Meja</label>
              <select id="b-meja" value={meja} onChange={(e) => { setMeja(Number(e.target.value)); setPilih(null); setErr(""); }}>
                {DAFTAR_MEJA.map((m) => <option key={m} value={m}>{namaMeja(m)}</option>)}
              </select>
            </div>
            <div className="fld">
              <label htmlFor="b-tgl">Tanggal</label>
              <input id="b-tgl" type="date" value={tgl} min={hariIni()} onChange={(e) => { if (validYmd(e.target.value)) { setTgl(e.target.value); setPilih(null); setErr(""); } }} />
            </div>
            <div className="fld fld--full">
              <span id="b-jam-l">Jam yang dipilih</span>
              <JamPicker value={pilih} onChange={(v) => { setPilih(v); setErr(""); }} meja={meja} tanggal={tgl} />
            </div>
          </div>

          {err && <p className="alert" role="alert" style={{ marginTop: 18 }}>{err}</p>}
          <div className="acts">
            <span className="acts__note">{saving ? "Menyimpan…" : "Tersimpan di database Tera."}</span>
            <Link to="/dashboard/booking" className="bbtn">Batal</Link>
            <button type="submit" className="bbtn bbtn--primary" disabled={saving}>{saving ? "Menyimpan…" : "Simpan booking"}</button>
          </div>
        </form>

        <aside className="side-info">
          <small>Cek ketersediaan</small>
          <h3>Satu meja, satu sesi</h3>
          <p>Jam yang sedang dipakai atau sudah dibooking tidak bisa dipilih. Slot yang sedang berjalan hari ini ikut terkunci.</p>
        </aside>
      </div>
    </AdminLayout>
  );
}

/* ============================================================
   HALAMAN 3 — DETAIL BOOKING  (/dashboard/booking/:kode)
   Ubah jadwal & batalkan booking berfungsi pada data contoh.
   ============================================================ */
export function BookingDetail() {
  const bookings = useBookings();
  const nav = useNavigate();
  const { kode } = useParams();
  const b = bookings.find((x) => x.kode === String(kode).toUpperCase());
  const [saving, setSaving] = useState(false);

  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(false);
  const [meja, setMeja] = useState(1);
  const [tgl, setTgl] = useState(hariIni());
  const [pilih, setPilih] = useState(null);
  const [konfirm, setKonfirm] = useState(false);
  const [err, setErr] = useState("");

  const layoutProps = {
    q, setQ, onSearch: (v) => nav(`/dashboard/booking?q=${encodeURIComponent(v.trim().slice(0, 40))}`),
    placeholder: "Cari kode booking", notif: notifBooking(bookings),
  };

  if (!b) {
    return (
      <AdminLayout judul="Detail booking" sub="Booking tidak ditemukan." {...layoutProps}>
        <Gaya />
        <Link to="/dashboard/booking" className="bbtn back">‹ Jadwal booking</Link>
        <section className="card"><p className="empty">{state.error ? `Belum bisa memuat data: ${state.error}` : !state.loaded ? "Memuat booking…" : `Booking dengan kode “${kode}” tidak ditemukan.`}</p></section>
      </AdminLayout>
    );
  }

  const batal = b.status !== "terjadwal";

  function mulaiUbah() {
    setMeja(b.meja); setTgl(b.tanggal); setPilih({ mulai: b.mulai, selesai: b.selesai }); setErr(""); setKonfirm(false); setEdit(true);
  }
  async function simpanUbah() {
    const msg = cekJadwal({ meja, tanggal: tgl, pilih, kecuali: b.kode });
    if (msg) return setErr(msg);
    setSaving(true);
    try {
      await ubahJadwal(b.kode, { meja, tanggal: tgl, mulai: pilih.mulai, selesai: pilih.selesai });
      setEdit(false);
      return setErr("");
    } catch (e) {
      return setErr(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function batalkan() {
    setSaving(true);
    try {
      await batalkanBooking(b.kode);
      setKonfirm(false);
      setErr("");
    } catch (e) {
      setKonfirm(false);
      setErr(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminLayout judul="Detail booking" sub="Periksa jadwal sebelum mengubah atau membatalkan reservasi." {...layoutProps}>
      <Gaya />
      <Link to="/dashboard/booking" className="bbtn back">‹ Jadwal booking</Link>
      <div className="split">
        <section className="card">
          <div className="card__head"><h2>Informasi booking</h2><span className={`pill pill--${b.status}`}>{LABEL[b.status]}</span></div>
          <p className="card__datehead">{tglPanjang(b.tanggal)} · WIB</p>

          <div className="fgrid">
            <div className="fld"><label htmlFor="d-kode">Kode booking</label><input id="d-kode" value={b.kode} readOnly /></div>
            <div className="fld"><label htmlFor="d-nama">Nama pemesan</label><input id="d-nama" value={b.nama} readOnly /></div>
            {edit ? (
              <>
                <div className="fld">
                  <label htmlFor="d-meja">Meja</label>
                  <select id="d-meja" value={meja} onChange={(e) => { setMeja(Number(e.target.value)); setPilih(null); setErr(""); }}>
                    {DAFTAR_MEJA.map((m) => <option key={m} value={m}>{namaMeja(m)}</option>)}
                  </select>
                </div>
                <div className="fld">
                  <label htmlFor="d-tgl">Tanggal</label>
                  <input id="d-tgl" type="date" value={tgl} min={hariIni()} onChange={(e) => { if (validYmd(e.target.value)) { setTgl(e.target.value); setPilih(null); setErr(""); } }} />
                </div>
                <div className="fld fld--full">
                  <span>Jam reservasi</span>
                  <JamPicker value={pilih} onChange={(v) => { setPilih(v); setErr(""); }} meja={meja} tanggal={tgl} kecuali={b.kode} />
                </div>
              </>
            ) : (
              <>
                <div className="fld"><label htmlFor="d-meja2">Meja</label><input id="d-meja2" value={namaMeja(b.meja)} readOnly /></div>
                <div className="fld"><label htmlFor="d-jam">Jam reservasi</label><input id="d-jam" value={rentangJam(b)} readOnly /></div>
                <div className="fld fld--full"><label htmlFor="d-st">Status</label><input id="d-st" value={LABEL[b.status]} readOnly /></div>
              </>
            )}
          </div>

          {err && <p className="alert" role="alert" style={{ marginTop: 18 }}>{err}</p>}

          {konfirm && (
            <div className="confirm" role="alertdialog" aria-label="Konfirmasi pembatalan">
              <p>Batalkan booking <b>{b.kode}</b>? Slot {rentangJam(b)} di {namaMeja(b.meja)} akan dibuka kembali.</p>
              <div className="acts">
                <button type="button" className="bbtn bbtn--primary" onClick={batalkan} disabled={saving}>Ya, batalkan</button>
                <button type="button" className="bbtn" onClick={() => setKonfirm(false)}>Tidak</button>
              </div>
            </div>
          )}

          <div className="acts">
            {batal && <span className="acts__note">Booking ini sudah {LABEL[b.status].toLowerCase()} dan tidak bisa diubah.</span>}
            {edit ? (
              <>
                <button type="button" className="bbtn bbtn--primary" onClick={simpanUbah} disabled={saving}>{saving ? "Menyimpan…" : "Simpan perubahan"}</button>
                <button type="button" className="bbtn" onClick={() => { setEdit(false); setErr(""); }}>Batal ubah</button>
              </>
            ) : (
              <>
                <button type="button" className="bbtn bbtn--primary" onClick={mulaiUbah} disabled={batal}>Ubah jadwal</button>
                <button type="button" className="bbtn" onClick={() => setKonfirm(true)} disabled={batal || konfirm}>Batalkan booking</button>
              </>
            )}
          </div>
        </section>

        <aside className="side-info">
          <small>Terhubung ke meja</small>
          <h3>Reservasi bukan sesi bermain</h3>
          <p>Booking memblokir slot pada jadwal. Status meja baru berubah menjadi terpakai saat sesi bermain dimulai.</p>
        </aside>
      </div>
    </AdminLayout>
  );
}
export { useBookings, hariIni, namaMeja };