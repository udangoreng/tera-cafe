import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

/* halaman pengunjung */
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";
import Billiard from "./pages/user/billiard";
import Bantuan from "./pages/user/bantuan";
import Meja from "./pages/user/meja";

/* halaman admin */
import RequireAuth from "./pages/admin/RequireAuth";
import Login from "./pages/admin/login";
import Dashboard from "./pages/admin/dashboard";
import Booking, { BookingBaru, BookingDetail } from "./pages/admin/booking";
import Staff from "./pages/admin/staff";
import KelolaMenu from "./pages/admin/kelolamenu";
import KritikSaran from "./pages/admin/kritiksaran";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ----- pengunjung ----- */}
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/billiard" element={<Billiard />} />
        <Route path="/bantuan" element={<Bantuan />} />
        <Route path="/meja/:id" element={<Meja />} />

        {/* ----- login ----- */}
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
        {/* ----- admin: owner & staf ----- */}
        <Route path="/staff" element={<RequireAuth><Staff /></RequireAuth>} />
        <Route path="/dashboard/booking" element={<RequireAuth><Booking /></RequireAuth>} />
        <Route path="/dashboard/booking/baru" element={<RequireAuth><BookingBaru /></RequireAuth>} />
        <Route path="/dashboard/booking/:kode" element={<RequireAuth><BookingDetail /></RequireAuth>} />
        <Route path="/dashboard/saran" element={<RequireAuth><KritikSaran /></RequireAuth>} />

        {/* ----- admin: khusus owner (back-end juga memeriksa role) ----- */}
        <Route path="/dashboard" element={<RequireAuth role="owner"><Dashboard /></RequireAuth>} />
        <Route path="/dashboard/menu" element={<RequireAuth role="owner"><KelolaMenu /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;