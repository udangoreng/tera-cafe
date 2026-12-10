import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/user/home";
import Menu from "./pages/user/menu";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<Menu />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;