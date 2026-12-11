import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";
import Billiard from "./pages/user/billiard";
import Bantuan from "./pages/user/bantuan";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/billiard" element={<Billiard />} />
        <Route path="/bantuan" element={<Bantuan />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;