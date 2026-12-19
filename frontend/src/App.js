import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

/* halaman pengunjung */
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";
import Billiard from "./pages/user/billiard";
import Bantuan from "./pages/user/bantuan";

/* halaman admin */
import Login from "./pages/admin/login";
import Dashboard from "./pages/admin/dashboard";
import Staff from "./pages/admin/staff";
import RequireAuth from "./pages/admin/RequireAuth";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ----- pengunjung ----- */}
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/billiard" element={<Billiard />} />
        <Route path="/bantuan" element={<Bantuan />} />

        {/* ----- admin ----- */}
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/staff"
          element={
            <RequireAuth>
              <Staff />
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;