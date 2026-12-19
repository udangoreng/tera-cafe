import { Navigate } from "react-router-dom";

/* ============================================================
   PENJAGA HALAMAN ADMIN
   Simpan di: src/pages/admin/RequireAuth.jsx

   Cara kerja: kalau belum ada tanda login ("tera_admin" di
   localStorage, diisi oleh login.jsx), pengunjung dialihkan ke /login.

   CATATAN: ini hanya penjaga tampilan untuk demo. Keamanan sungguhan
   harus dicek di backend Express (verifikasi token di setiap API).
   ============================================================ */
function RequireAuth({ children }) {
  let token = null;
  try {
    token = localStorage.getItem("tera_admin");
  } catch (e) {
    token = null;
  }

  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default RequireAuth;