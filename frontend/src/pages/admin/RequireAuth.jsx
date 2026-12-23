import { Navigate } from "react-router-dom";
import { auth } from "../../services/api";

/* ============================================================
   PENJAGA HALAMAN ADMIN
   - Belum login -> dialihkan ke /login.
   - role="owner" -> hanya akun owner; staf dialihkan ke /staff.
   Keamanan sungguhan tetap di back-end: setiap endpoint /staff dan
   /owner memverifikasi JWT & role (401/403). Penjaga ini hanya
   mengatur tampilan; token kedaluwarsa otomatis memicu logout
   lewat interceptor di services/api.js.
   ============================================================ */
function RequireAuth({ children, role }) {
  const token = auth.getToken();
  if (!token) return <Navigate to="/login" replace />;

  if (role) {
    const user = auth.getUser();
    if (user && user.role !== role) return <Navigate to="/staff" replace />;
  }
  return children;
}

export default RequireAuth;
