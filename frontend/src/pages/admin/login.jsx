import { useState } from "react";
import { useNavigate } from "react-router-dom";

/* ============================================================
   HALAMAN LOGIN ADMIN TERA — satu file (struktur + CSS + JS)
   Alamat: /login   (contoh lokal: http://localhost:5173/login)
   Simpan di: src/pages/admin/login.jsx

   GAMBAR opsional (foto barista di panel kiri):
   public/images/admin/login-photo.jpg
   Kalau belum ada, area foto tampil gradien hijau.

   MODE DEMO: selama DEMO = true, email & sandi apa saja bisa masuk.
   Nanti set DEMO = false dan sambungkan ke API Express (lihat TODO).
   ============================================================ */

const DEMO = true;
const API = "http://localhost:5000/api"; // sesuaikan dengan backend Express
const IMG = { photo: "/images/admin/login-photo.jpg" };

/* ---------------- CSS ---------------- */
const css = `
@import url("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Sans:wght@400;500;700&display=swap");

.lg {
  --green: #10302a;
  --green-deep: #0f2820;
  --gold: #e3b98a;
  --cream: #f6f1e7;
  --paper: #fffbf3;
  --mint: #e1eadd;
  --orange: #ee7a42;
  --ink: #17221f;
  --muted: #5d6b66;
  --line: #d9d2c0;
  --serif: "Cormorant Garamond", Georgia, serif;
  --sans: "DM Sans", system-ui, sans-serif;
}
.lg *, .lg *::before, .lg *::after { box-sizing: border-box; }
html, body { margin: 0; }
body { background: #f6f1e7; }

.lg {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(380px, 40%) 1fr;
  gap: 28px;
  padding: 28px;
  background: var(--cream);
  font-family: var(--sans);
  color: var(--ink);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.lg :focus-visible { outline: 3px solid #3cc4df; outline-offset: 3px; }

/* ----- panel kiri ----- */
.lg__side {
  display: flex;
  flex-direction: column;
  background: var(--green-deep);
  color: #fff;
  border-radius: 28px;
  padding: 42px 42px 30px;
  overflow: hidden;
}
.lg__brand { display: flex; align-items: center; gap: 14px; }
.lg__logo { font-family: var(--serif); font-size: 2rem; line-height: 1; color: var(--paper); font-weight: 500; }
.lg__brand i { width: 1px; height: 22px; background: rgba(255,255,255,.28); }
.lg__area { font-size: .68rem; letter-spacing: .14em; text-transform: uppercase; color: var(--gold); font-weight: 700; }

.lg__title {
  font-family: var(--serif);
  font-weight: 500;
  font-size: clamp(2.8rem, 5vw, 4.4rem);
  line-height: 1.02;
  letter-spacing: -.01em;
  color: var(--paper);
  margin: 38px 0 0;
}
.lg__title span { display: block; color: var(--gold); }
.lg__lead { margin-top: 18px; color: #dfe9e3; max-width: 44ch; }

.lg__photo {
  position: relative;
  margin-top: auto;
  padding-top: 28px;
  flex: 1 1 auto;
  min-height: 220px;
  display: flex;
}
.lg__photo > div {
  position: relative;
  flex: 1;
  border-radius: 18px;
  overflow: hidden;
  background:
    radial-gradient(260px 200px at 80% 10%, rgba(238,122,66,.55), transparent 70%),
    linear-gradient(160deg, #1d4a40, var(--green));
}
.lg__photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

.lg__foot { display: flex; justify-content: space-between; gap: 12px; margin-top: 20px; font-size: .82rem; color: #dfe9e3; }
.lg__foot b { font-size: .62rem; letter-spacing: .14em; text-transform: uppercase; color: var(--gold); font-weight: 700; align-self: center; }

/* ----- kartu form ----- */
.lg__main { display: grid; place-items: center; padding: 12px; }
.lg__card {
  width: min(453px, 100%);
  background: var(--paper);
  border: 1px solid #e6dfcd;
  border-radius: 26px;
  padding: 36px 36px 30px;
}
.lg__pill {
  display: inline-block;
  background: var(--mint);
  color: var(--green);
  font-size: .62rem;
  letter-spacing: .12em;
  text-transform: uppercase;
  font-weight: 700;
  padding: 6px 12px;
  border-radius: 99px;
}
.lg__card h1 {
  font-family: var(--serif);
  font-weight: 500;
  font-size: clamp(2.1rem, 4vw, 2.7rem);
  line-height: 1.1;
  color: var(--green);
  margin: 12px 0 8px;
}
.lg__card > p { color: var(--muted); font-size: .94rem; max-width: 40ch; }

.lg__form { display: grid; gap: 18px; margin-top: 26px; }
.lg__field label { display: block; font-size: .84rem; font-weight: 700; color: var(--green); margin-bottom: 8px; }
.lg__input { position: relative; }
.lg__input input {
  width: 100%;
  font: inherit;
  font-size: .92rem;
  color: var(--ink);
  background: #fff;
  border: 1.5px solid var(--line);
  border-radius: 12px;
  padding: 12px 16px;
  height: 46px;
  transition: border-color .2s, box-shadow .2s;
}
.lg__input input::placeholder { color: #7a8680; }
.lg__input input:focus { outline: none; border-color: var(--green); box-shadow: 0 0 0 3px rgba(16,48,42,.12); }
.lg__input input[aria-invalid="true"] { border-color: #c4511c; }
.lg__input--pw input { padding-right: 76px; }
.lg__eye {
  position: absolute; right: 8px; top: 50%; transform: translateY(-50%);
  font: inherit; font-size: .76rem; font-weight: 700; color: var(--green);
  background: transparent; border: 0; border-radius: 8px; padding: 6px 10px; cursor: pointer;
}
.lg__eye:hover { background: #efe8d8; }

.lg__err {
  background: #fde8db; color: #8d3d14; border-radius: 12px;
  padding: 10px 14px; font-size: .86rem;
}

.lg__btn {
  font: inherit; font-weight: 700; font-size: .95rem;
  width: 100%; height: 48px;
  color: #fff; background: var(--green-deep);
  border: 0; border-radius: 12px; cursor: pointer;
  transition: background .2s, transform .2s;
}
.lg__btn:hover:not(:disabled) { background: #0a1f19; transform: translateY(-1px); }
.lg__btn:disabled { opacity: .65; cursor: progress; }

.lg__help { text-align: center; font-size: .78rem; color: var(--muted); margin-top: 18px; }

/* ----- responsif ----- */
@media (max-width: 1100px) {
  .lg { grid-template-columns: minmax(320px, 40%) 1fr; padding: 20px; gap: 20px; }
  .lg__side { padding: 32px 28px 24px; }
}
@media (max-width: 860px) {
  .lg { grid-template-columns: 1fr; gap: 16px; padding: 14px; }
  .lg__side { border-radius: 22px; padding: 26px 24px 22px; }
  .lg__title { margin-top: 22px; font-size: clamp(2.4rem, 9vw, 3.4rem); }
  .lg__photo { flex: none; height: 200px; min-height: 0; margin-top: 24px; padding-top: 0; }
  .lg__main { padding: 0 0 12px; }
  .lg__card { width: min(520px, 100%); }
}
@media (max-width: 520px) {
  .lg { padding: 10px; }
  .lg__side { padding: 22px 20px 18px; }
  .lg__lead { font-size: .92rem; }
  .lg__photo { display: none; }
  .lg__foot { margin-top: 22px; }
  .lg__card { padding: 28px 22px 24px; border-radius: 22px; }
}
@media (prefers-reduced-motion: reduce) {
  .lg__btn, .lg__input input { transition: none; }
}
`;

function hideBroken(e) {
  e.currentTarget.style.visibility = "hidden";
}

/* ---------------- HALAMAN LOGIN ---------------- */
function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function kirim(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !sandi) {
      setError("Isi email kerja dan kata sandi dulu.");
      return;
    }

    setLoading(true);
    try {
      if (DEMO) {
        await new Promise((r) => setTimeout(r, 600));
        localStorage.setItem("tera_admin", "demo");
        navigate("/dashboard");
        return;
      }

      /* TODO: sambungkan ke backend Express
         Endpoint contoh: POST /api/auth/login */
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, sandi }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Email atau kata sandi belum cocok.");
      localStorage.setItem("tera_admin", data.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Server belum bisa dihubungi. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{css}</style>
      <div className="lg">
        {/* ===== PANEL KIRI ===== */}
        <aside className="lg__side">
          <div className="lg__brand">
            <span className="lg__logo">Tera</span>
            <i />
            <span className="lg__area">Area admin</span>
          </div>

          <h2 className="lg__title">
            Ruang kerja
            <span>tim Tera.</span>
          </h2>
          <p className="lg__lead">Kelola menu, reservasi, dan antrean Tera dari satu tempat.</p>

          <div className="lg__photo">
            <div>
              <img src={IMG.photo} alt="" onError={hideBroken} />
            </div>
          </div>

          <div className="lg__foot">
            <b>Coffee, bites &amp; comfort</b>
            <span>Khusus tim Tera</span>
          </div>
        </aside>

        {/* ===== KARTU FORM ===== */}
        <main className="lg__main">
          <section className="lg__card">
            <span className="lg__pill">Akses internal</span>
            <h1>Masuk sebagai admin</h1>
            <p>Masuk dengan akun staf untuk mengakses panel admin Tera.</p>

            <form className="lg__form" onSubmit={kirim} noValidate>
              <div className="lg__field">
                <label htmlFor="email">Email kerja</label>
                <div className="lg__input">
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nama@contoh.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!error && !email.trim()}
                  />
                </div>
              </div>

              <div className="lg__field">
                <label htmlFor="sandi">Kata sandi</label>
                <div className="lg__input lg__input--pw">
                  <input
                    id="sandi"
                    type={lihat ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    value={sandi}
                    onChange={(e) => setSandi(e.target.value)}
                    aria-invalid={!!error && !sandi}
                  />
                  <button type="button" className="lg__eye" onClick={() => setLihat((v) => !v)} aria-pressed={lihat}>
                    {lihat ? "Sembunyikan" : "Lihat"}
                  </button>
                </div>
              </div>

              {error && <p className="lg__err" role="alert">{error}</p>}

              <button type="submit" className="lg__btn" disabled={loading}>
                {loading ? "Memproses…" : "Masuk ke panel"}
              </button>
            </form>

            <p className="lg__help">Butuh bantuan akses? Hubungi pengelola Tera.</p>
          </section>
        </main>
      </div>
    </>
  );
}

export default Login;