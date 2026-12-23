import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "./dashboard";
import { getMenu, createMenuItem, updateMenuItem, deleteMenuItem } from "../../services/api";

/* KELOLA MENU ADMIN (daftar, tambah, edit, hapus, tandai habis) — terhubung ke back-end:
   GET /menu, POST/PATCH/DELETE /owner/menu. Perubahan langsung tampil di halaman menu publik. */
const NAMA_KATEGORI = { coffee: "Kopi", noncoffee: "Non-kopi", food: "Makanan", snack: "Camilan", snacks: "Camilan" };
const labelGrup = (k, sk) => `${NAMA_KATEGORI[k] || k} · ${sk}`;

function ratakan(grouped) {
  const out = [];
  Object.entries(grouped || {}).forEach(([kategori, subs]) => {
    Object.entries(subs).forEach(([subkategori, items]) => {
      items.forEach((i) => out.push({ id: i.id, nama: i.nama, harga: i.harga, tersedia: i.tersedia, kategori, subkategori }));
    });
  });
  return out;
}
const angka = (s) => Number(String(s).replace(/\D/g, "").slice(0, 8));
const ribuan = (n) => (n ? n.toLocaleString("id-ID") : "");
const rupiah = (n) => `Rp${n.toLocaleString("id-ID")}`;

const css = `
.mn-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 22px; border-radius: 99px; border: 1px solid var(--line); background: #fff; color: var(--green); font-weight: 700; font-size: .86rem; }
.mn-btn:hover { border-color: var(--green); }
.mn-btn--utama { background: var(--green-soft); border-color: var(--green-soft); color: #fff; }
.mn-btn--hapus { color: #963c34; }
.mn-btn--merah { background: #963c34; border-color: #963c34; color: #fff; }
.mn-back { align-self: flex-start; }
.mn-tbl { width: 100%; border-collapse: collapse; margin-top: 18px; font-size: .9rem; }
.mn-tbl th { text-align: left; font-size: .76rem; color: var(--muted); padding: 8px 12px 12px 0; }
.mn-tbl td { padding: 10px 12px 10px 0; border-top: 1px solid #e3dccb; }
.mn-tbl td:first-child { font-weight: 700; color: var(--green); }
.mn-tbl th:first-child { width: 50%; }
.mn-ok { background: #d8f0dc; color: #1c6b36; border-radius: 14px; padding: 12px 18px; font-size: .88rem; font-weight: 700; margin-bottom: 14px; }
.mn-aksi { display: flex; gap: 8px; }
.mn-split { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; align-items: start; }
.mn-grid { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 3fr); gap: 18px; margin: 20px 0; padding: 20px 0; border-block: 1px solid #e3dccb; }
.mn-fld { display: grid; gap: 8px; font-size: .86rem; font-weight: 700; color: var(--green); }
.mn-box { display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 18px; border: 1px solid var(--line); border-radius: 14px; background: #fff; }
.mn-box--isi { background: var(--cream); }
.mn-box:focus-within { border-color: var(--green); }
.mn-box input { border: 0; outline: 0; background: transparent; width: 100%; min-width: 0; font-weight: 400; color: var(--ink); }
.mn-acts { display: flex; justify-content: flex-end; align-items: center; gap: 12px; flex-wrap: wrap; }
.mn-info { background: #e8ede4; border-radius: 22px; padding: 26px; color: var(--muted); font-size: .88rem; }
.mn-info h3 { color: var(--green); font-size: 1.3rem; margin: 6px 0 14px; }
.mn-info p { border-top: 1px solid #d5dccf; padding-top: 14px; margin-top: 14px; }
.mn-err { color: #963c34; font-size: .86rem; margin-bottom: 14px; }
.mn-overlay { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px; background: rgba(16,48,42,.5); }
.mn-modal { width: min(480px, 100%); max-height: 100%; overflow-y: auto; background: #fff; border-radius: 26px; padding: 26px; }
.mn-modal h2 { color: var(--green); margin: 18px 0 6px; }
.mn-modal p { color: var(--muted); font-size: .9rem; }
.mn-item { display: flex; justify-content: space-between; gap: 12px; background: var(--cream); border-radius: 14px; padding: 14px 18px; margin: 18px 0; }
.mn-label { display: inline-block; background: #fbe8e2; color: #963c34; font-size: .72rem; font-weight: 700; padding: 6px 14px; border-radius: 99px; }
@media (max-width: 1100px) { .mn-split { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 760px) {
  .mn-grid { grid-template-columns: minmax(0, 1fr); }
  .mn-acts .mn-btn { flex: 1 1 140px; }
  .mn-tbl thead { display: none; }
  .mn-tbl, .mn-tbl tbody, .mn-tbl td { display: block; }
  .mn-tbl tr { display: grid; gap: 4px; padding: 14px 0; border-top: 1px solid #e3dccb; }
  .mn-tbl td { padding: 0; border: 0; }
  .mn-aksi { margin-top: 8px; }
  .mn-aksi .mn-btn { flex: 1; }
}
`;

export default function KelolaMenu() {
  const [menu, setMenu] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [muatErr, setMuatErr] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null); // null = daftar; id null = tambah
  const [hapus, setHapus] = useState(null);
  const [err, setErr] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [flash, setFlash] = useState("");

  const muat = useCallback(async () => {
    try { setMenu(ratakan(await getMenu())); setMuatErr(""); } catch (e) { setMuatErr(e.message); } finally { setMemuat(false); }
  }, []);
  useEffect(() => { muat(); }, [muat]);

  useEffect(() => {
    if (!flash) return undefined;
    const t = setTimeout(() => setFlash(""), 4000);
    return () => clearTimeout(t);
  }, [flash]);

  useEffect(() => {
    const esc = (e) => e.key === "Escape" && setHapus(null);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);

  const grup = [...new Map(menu.map((m) => [`${m.kategori}|${m.subkategori}`, m])).values()];
  const edit = form && form.id !== null;
  const buka = (data) => { setForm(data); setErr(""); setQ(""); };
  const cari = (v) => { setQ(v); setForm(null); };
  const rows = menu.filter((m) => m.nama.toLowerCase().includes(q.trim().toLowerCase()));

  async function simpan(e) {
    e.preventDefault();
    if (sibuk) return undefined;
    const nama = form.nama.trim();
    if (!nama) return setErr("Isi nama menu.");
    if (!form.harga) return setErr("Isi harga menu.");
    if (menu.some((m) => m.id !== form.id && m.nama.toLowerCase() === nama.toLowerCase())) return setErr("Nama menu sudah ada.");
    setSibuk(true);
    try {
      if (edit) {
        await updateMenuItem(form.id, { name: nama, price: form.harga });
      } else {
        const [kategori, subkategori] = (form.grup || "").split("|");
        if (!kategori) { setSibuk(false); return setErr("Pilih kategori menu."); }
        await createMenuItem({ category: kategori, subcategory: subkategori, name: nama, price: form.harga });
      }
      await muat();
      setFlash(edit ? "Perubahan menu tersimpan." : "Menu baru ditambahkan.");
      return setForm(null);
    } catch (e2) {
      return setErr(e2.message);
    } finally {
      setSibuk(false);
    }
  }

  async function ubahStok(m) {
    try { await updateMenuItem(m.id, { available: !m.tersedia }); await muat(); } catch (e) { setMuatErr(e.message); }
  }

  async function hapusItem() {
    setSibuk(true);
    try { await deleteMenuItem(hapus.id); await muat(); setFlash("Menu dihapus."); } catch (e) { setMuatErr(e.message); } finally { setSibuk(false); setHapus(null); }
  }

  const judul = !form ? "Kelola menu" : edit ? "Edit menu" : "Tambah menu";
  const sub = !form ? "Atur katalog makanan dan minuman yang tampil di menu Tera."
    : edit ? "Perbarui nama dan harga item di katalog Tera." : "Tambahkan makanan atau minuman baru ke katalog Tera.";

  return (
    <AdminLayout judul={judul} sub={sub} q={q} setQ={cari} placeholder="Cari nama menu">
      <style>{css}</style>

      {flash && <p className="mn-ok" role="status">{flash}</p>}
      {muatErr && <p className="mn-err" role="alert">{muatErr}</p>}

      {!form ? (
        <section className="card">
          <div className="card__head">
            <div><h2>Katalog menu</h2><p className="card__sub">Kelola nama dan harga menu Tera.</p></div>
            <button type="button" className="mn-btn mn-btn--utama" onClick={() => buka({ id: null, nama: "", harga: 0, grup: grup[0] ? `${grup[0].kategori}|${grup[0].subkategori}` : "" })}>+ Tambah menu</button>
          </div>
          {memuat ? <p className="empty">Memuat menu…</p> : rows.length === 0 ? <p className="empty">Menu tidak ditemukan.</p> : (
            <table className="mn-tbl">
              <thead><tr><th>Nama menu</th><th>Harga</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td>{m.nama}</td>
                    <td>{rupiah(m.harga)}</td>
                    <td><button type="button" className="mn-btn" onClick={() => ubahStok(m)} aria-label={`${m.nama}: ${m.tersedia ? "tersedia, ketuk untuk tandai habis" : "habis, ketuk untuk tandai tersedia"}`}>{m.tersedia ? "Tersedia" : "Habis"}</button></td>
                    <td>
                      <div className="mn-aksi">
                        <button type="button" className="mn-btn" onClick={() => buka(m)}>Edit</button>
                        <button type="button" className="mn-btn mn-btn--hapus" onClick={() => setHapus(m)}>Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : (
        <>
          <button type="button" className="mn-btn mn-back" onClick={() => setForm(null)}>‹ Kembali ke katalog</button>
          <div className="mn-split">
            <form className="card" onSubmit={simpan} noValidate>
              <h2>Informasi menu</h2>
              <p className="card__sub">Kolom bertanda * wajib diisi.</p>
              <div className="mn-grid">
                <label className="mn-fld">Nama menu *
                  <span className={`mn-box ${edit ? "mn-box--isi" : ""}`}>
                    <input value={form.nama} maxLength={60} placeholder="Contoh: Americano" onChange={(e) => { setForm({ ...form, nama: e.target.value }); setErr(""); }} />
                  </span>
                </label>
                <label className="mn-fld">Harga *
                  <span className={`mn-box ${edit ? "mn-box--isi" : ""}`}>
                    Rp
                    <input inputMode="numeric" value={ribuan(form.harga)} placeholder="Contoh: 18.000" onChange={(e) => { setForm({ ...form, harga: angka(e.target.value) }); setErr(""); }} />
                  </span>
                </label>
              </div>
              <label className="mn-fld" style={{ marginBottom: 18 }}>Kategori
                {edit ? (
                  <span className="mn-box mn-box--isi">{labelGrup(form.kategori, form.subkategori)}</span>
                ) : (
                  <span className="mn-box">
                    <select value={form.grup} onChange={(e) => { setForm({ ...form, grup: e.target.value }); setErr(""); }} style={{ border: 0, outline: 0, background: "transparent", width: "100%", font: "inherit" }}>
                      {grup.map((g) => <option key={`${g.kategori}|${g.subkategori}`} value={`${g.kategori}|${g.subkategori}`}>{labelGrup(g.kategori, g.subkategori)}</option>)}
                    </select>
                  </span>
                )}
              </label>
              {err && <p className="mn-err" role="alert">{err}</p>}
              <div className="mn-acts">
                <button type="button" className="mn-btn" onClick={() => setForm(null)}>Batal</button>
                <button type="submit" className="mn-btn mn-btn--utama" disabled={sibuk}>{sibuk ? "Menyimpan…" : edit ? "Simpan perubahan" : "Simpan menu"}</button>
              </div>
            </form>
            <aside className="mn-info">
              <small>Katalog publik</small>
              <h3>{edit ? "Sebelum memperbarui" : "Sebelum menambahkan"}</h3>
              <p>{edit ? "Periksa nama item dan harga sebelum menyimpan." : "Gunakan nama item yang mudah dikenali pelanggan."}</p>
              <p>{edit ? "Perubahan yang disimpan akan tampil di daftar menu publik." : "Cantumkan harga menu dalam rupiah."}</p>
            </aside>
          </div>
        </>
      )}

      {hapus && (
        <div className="mn-overlay" onClick={() => setHapus(null)}>
          <div className="mn-modal" role="alertdialog" aria-modal="true" aria-labelledby="mn-judul" onClick={(e) => e.stopPropagation()}>
            <span className="mn-label">Tindakan permanen</span>
            <h2 id="mn-judul">Hapus menu ini?</h2>
            <p>Item ini akan dihapus dari katalog Tera. Tindakan ini tidak bisa dibatalkan.</p>
            <div className="mn-item"><b>{hapus.nama}</b><span>{rupiah(hapus.harga)}</span></div>
            <div className="mn-acts">
              <button type="button" className="mn-btn" autoFocus onClick={() => setHapus(null)}>Batal</button>
              <button type="button" className="mn-btn mn-btn--merah" onClick={hapusItem} disabled={sibuk}>{sibuk ? "Menghapus…" : "Hapus menu"}</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}