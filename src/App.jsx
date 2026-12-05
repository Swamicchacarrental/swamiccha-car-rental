import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
BrowserRouter,
Routes,
Route,
Navigate,
} from "react-router-dom";

import Loader from "./components/Loader/Loader";
import Home from "./pages/Home";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import FinanceDashboard from "./pages/FinanceDashboard";
import BookingForm from "./pages/BookingForm";

function App() {
  const isAdminDomain =
    window.location.hostname === "admin.swamichhacarrental.in";

  const [loading, setLoading] = useState(false);

useEffect(() => {
const timer = setTimeout(() => {
setLoading(false);
}, 2500);


return () => clearTimeout(timer);


}, []);

if (loading) {
return ( <AnimatePresence mode="wait"> <Loader /> </AnimatePresence>
);
}

return ( <BrowserRouter> <Routes>
<Route
  path="/"
  element={
    isAdminDomain ? (
      <Navigate to="/admin/login" replace />
    ) : (
      <Home />
    )
  }
/>


    <Route
      path="/admin/login"
      element={<AdminLogin />}
    />

    <Route
      path="/admin/dashboard"
      element={<AdminDashboard />}
    />
<Route path="/admin/finance" element={<FinanceDashboard />} />
    <Route
      path="/admin/booking"
      element={<BookingForm />}
    />

    <Route
      path="*"
      element={<Navigate to="/" replace />}
    />
  </Routes>
</BrowserRouter>


);
}

export default App;
