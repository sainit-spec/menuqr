import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import QRPage from "./pages/QRPage";
import CustomerMenu from "./pages/CustomerMenu";
import Kitchen from "./pages/Kitchen";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard/:slug" element={<Dashboard />} />
      <Route path="/qr/:slug" element={<QRPage />} />
      <Route path="/menu/:slug" element={<CustomerMenu />} />
      <Route path="/kitchen/:slug" element={<Kitchen />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
