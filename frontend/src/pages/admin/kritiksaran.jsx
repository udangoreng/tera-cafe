import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "./dashboard";
import { getStaffFeedback } from "../../services/api";

/* KRITIK & SARAN ADMIN — data contoh di localStorage browser */
const KEY = "tera_saran_demo";
const AWAL = [{
  id: "KS-001",
  judul: "Pencahayaan di area billiard",
  topik: "Fasilitas",
  waktu: "2026-11-11T14:00:00+07:00",
  pesan: "Mohon lampu di sekitar Meja 02 dibuat lebih terang, terutama saat malam. Saat bermain, bola di sudut meja sulit terlihat.",
}];

function muat() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(data)) return data;
  } catch { /* pakai data awal */ }
  return AWAL;
}

/* dipanggil dari halaman Bantuan saat pengunjung mengirim saran */
export function tambahSaran(topik, pesan) {
  const list = muat();
  const isi = pesan.trim();
  const item = {
    id: `KS-${String(list.length + 1).padStart(3, "0")}`,
    judul: isi.length > 45 ? `${isi.slice(0, 45)}…` : isi,
    topik: topik || "Lainnya",
    waktu: new Date().toISOString(),
    pesan: isi,
  };
  try { localStorage.setItem(KEY, JSON.stringify([...list, item])); } catch { /* abaikan */ }
}

const tanggal = (iso, bulan) => {
  const d = new Date(iso);
  const opsi = { timeZone: "Asia/Jakarta" };
  const tgl = d.toLocaleDateString("id-ID", { ...opsi, day: "numeric", month: bulan, year: "numeric" });
  const jam = d.toLocaleTimeString("id-ID", { ...opsi, hour: "2-digit", minute: "2-digit" });
  return `${tgl}, ${jam} WIB`;
};

const css = `
.ks-info { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; background: #e9eee5; border-radius: 16px; padding: 16px 20px; }
.ks-info b { display: block; color: var(--green); font-size: .92rem; }
.ks-info p { color: var(--muted); font-size: .82rem; }
.ks-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 20px; border-radius: 99px; border: 1px solid var(--line); background: #fff; color: var(--green); font-weight: 700; font-size: .84rem; }
.ks-btn:hover { border-color: var(--green); }
.ks-btn--utama { background: var(--green-soft); border-color: var(--green-soft); color: #fff; }
.ks-tbl { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: .86rem; }
.ks-tbl th { text-align: left; font-size: .76rem; color: var(--muted); padding: 14px 12px 14px 0; border-block: 1px solid #e3dccb; }
.ks-tbl td { padding: 16px 12px 16px 0; border-bottom: 1px solid #e3dccb; }
.ks-tbl td b { display: block; color: var(--green); font-size: .95rem; overflow-wrap: anywhere; }
.ks-tbl td small { color: var(--muted); }
.ks-status { display: inline-block; background: #ece9dc; color: var(--green); font-size: .72rem; font-weight: 700; padding: 5px 12px; border-radius: 99px; }
.ks-kaki { font-size: .76rem; color: var(--muted); margin-top: 14px; }
.ks-detail { width: min(560px, 100%); }
.ks-atas { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: .74rem; font-weight: 700; color: var(--green); }
.ks-detail h2 { margin: 24px 0 14px; overflow-wrap: anywhere; }
.ks-meta { color: var(--muted); font-size: .9rem; }
.ks-waktu { color: var(--muted); font-size: .78rem; margin-top: 12px; padding-bottom: 20px; border-bottom: 1px solid #e3dccb; }
.ks-pesan { background: var(--cream); border-radius: 14px; padding: 16px; margin: 18px 0; font-size: .9rem; }
.ks-pesan b { display: block; color: var(--green); margin-bottom: 8px; font-size: .82rem; }
.ks-pesan p { white-space: pre-wrap; overflow-wrap: anywhere; }
@media (max-width: 760px) {
  .ks-info .ks-btn { width: 100%; }
  .ks-tbl thead { display: none; }
  .ks-tbl, .ks-tbl tbody, .ks-tbl td { display: block; }
  .ks-tbl tr { display: grid; gap: 8px; padding: 16px 0; border-top: 1px solid #e3dccb; }
  .ks-tbl td { padding: 0; border: 0; }
  .ks-tbl .ks-btn { width: 100%; }
}
`;

export default function KritikSaran() {
  const [list] = useState(muat);
  const [pilih, setPilih] = useState(null);
  const urut = [...list].sort((a, b) => new Date(b.waktu) - new Date(a.waktu));

  return (
    <AdminLayout judul="Kritik & Saran" sub="Tinjau kritik dan saran anonim yang dikirim dari halaman Bantuan & saran.">
      <style>{css}</style>

      {pilih ? (
        <section className="card ks-detail">
          <div className="ks-atas">
            <span>DETAIL MASUKAN / {pilih.id}</span>
            <span className="ks-status">Diterima</span>
          </div>
          <h2>{pilih.judul}</h2>
          <p className="ks-meta">{pilih.topik} · Pengguna anonim</p>
          <p className="ks-waktu">{tanggal(pilih.waktu, "long")}</p>
          <div className="ks-pesan"><b>Pesan pengguna</b><p>{pilih.pesan}</p></div>
          <button type="button" className="ks-btn" onClick={() => setPilih(null)}>Kembali ke kotak masuk</button>
        </section>
      ) : (
        <>
          <div className="ks-info">
            <div>
              <b>Masukan dari pengguna dikirim tanpa identitas</b>
              <p>Sumber: Bantuan &amp; saran. Admin tidak menerima nama, nomor telepon, atau email.</p>
            </div>
            <Link to="/bantuan" className="ks-btn">Coba formulir pengguna ↗</Link>
          </div>

          <section className="card">
            <div className="card__head">
              <div><h2>Kotak masuk</h2><p className="card__sub">Urutan dari masukan terbaru.</p></div>
              <span className="ks-status">{list.length} masukan contoh</span>
            </div>
            {urut.length === 0 ? <p className="empty">Belum ada masukan.</p> : (
              <table className="ks-tbl">
                <thead><tr><th>Pesan</th><th>Topik</th><th>Dikirim</th><th>Status</th><th>Aksi</th></tr></thead>
                <tbody>
                  {urut.map((s) => (
                    <tr key={s.id}>
                      <td><b>{s.judul}</b><small>{s.id} · Pengguna anonim</small></td>
                      <td>{s.topik}</td>
                      <td>{tanggal(s.waktu, "short")}</td>
                      <td><span className="ks-status">Diterima</span></td>
                      <td><button type="button" className="ks-btn ks-btn--utama" onClick={() => setPilih(s)}>Lihat detail →</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="ks-kaki">Menampilkan {list.length} masukan dari Bantuan &amp; saran.</p>
          </section>
        </>
      )}
    </AdminLayout>
  );
}

/* ---------------- Kartu untuk halaman Ringkasan ---------------- */
const kartuCss = `
.ksk { display: flex; align-items: center; flex-wrap: wrap; gap: 16px; }
.ksk__txt { flex: 1; min-width: 0; }
.ksk__txt p { color: var(--muted); font-size: .84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ksk__btn { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 20px; border-radius: 99px; background: var(--green-soft); color: #fff; font-weight: 700; font-size: .84rem; }
.ksk__btn:hover { background: var(--green); }
@media (max-width: 760px) {
  .ksk__txt { flex-basis: calc(100% - 60px); }
  .ksk__btn { width: 100%; }
}
`;

export function KartuSaran() {
  const [data, setData] = useState(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    getStaffFeedback().then(setData).catch(() => setGagal(true));
  }, []);

  const terbaru = data && data[0];
  return (
    <section className="card ksk">
      <style>{kartuCss}</style>
      <span className="ico-box" aria-hidden="true">💬</span>
      <div className="ksk__txt">
        <h2>Kritik &amp; Saran</h2>
        <p>
          {gagal ? "Data belum bisa dimuat."
            : !data ? "Memuat…"
            : terbaru ? `Terbaru: ${terbaru.topik || "Lainnya"} · ${terbaru.pesan}`
            : "Belum ada masukan."}
        </p>
      </div>
      <span className="tag">{data ? data.length : "–"} masukan</span>
      <Link to="/dashboard/saran" className="ksk__btn">Buka kotak masuk →</Link>
    </section>
  );
}