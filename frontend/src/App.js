import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";
import Billiard from "./pages/user/billiard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/billiard" element={<Billiard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;