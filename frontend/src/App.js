import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";
import Billiard from "./pages/user/billiard";
import Bantuan from "./pages/user/bantuan";
import Dashboard from "./pages/admin/dashboard";
import Staff from "./pages/admin/staff";
import Login from "./pages/admin/login";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/billiard" element={<Billiard />} />
        <Route path="/bantuan" element={<Bantuan />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/login" element={<Login />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;