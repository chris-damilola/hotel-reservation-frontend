import { useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { api } from "./api/client.js";
import { useAuth } from "./context/AuthContext.jsx";
import Layout from "./components/Layout.jsx";
import { Loading } from "./components/Shared.jsx";
import { AccountPage, BookingDetailsPage, BookingsPage, PaymentsPage } from "./pages/CustomerPages.jsx";
import { AdminUsersPage, DashboardPage, ManageHotelsPage, ManageRoomsPage, ManagerBookingsPage } from "./pages/ManagementPages.jsx";
import { AuthPage, HomePage, HotelDetailsPage } from "./pages/PublicPages.jsx";

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading label="Checking your account..." />;
  if (!user) return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role === "CUSTOMER" ? "/" : "/dashboard"} replace />;
  return children;
}

function WithLayout({ children }) {
  return <Layout>{children}</Layout>;
}

function NotFound() {
  return <div className="not-found"><span className="eyebrow">A LITTLE OFF THE MAP</span><h1>We can’t find that page.</h1><p className="muted">Let’s get you back to somewhere lovely.</p><a className="button button-dark" href="/">Back to exploring</a></div>;
}

function AppRoutes() {
  return <Routes>
    <Route path="/auth" element={<AuthPage />} />
    <Route path="/" element={<WithLayout><HomePage /></WithLayout>} />
    <Route path="/hotels/:hotelId" element={<WithLayout><HotelDetailsPage /></WithLayout>} />
    <Route path="/dashboard" element={<WithLayout><Protected roles={["ADMIN", "MANAGER"]}><DashboardPage /></Protected></WithLayout>} />
    <Route path="/manage/hotels" element={<WithLayout><Protected roles={["ADMIN", "MANAGER"]}><ManageHotelsPage /></Protected></WithLayout>} />
    <Route path="/manage/hotels/:hotelId/rooms" element={<WithLayout><Protected roles={["ADMIN", "MANAGER"]}><ManageRoomsPage /></Protected></WithLayout>} />
    <Route path="/manage/bookings" element={<WithLayout><Protected roles={["ADMIN", "MANAGER"]}><ManagerBookingsPage /></Protected></WithLayout>} />
    <Route path="/admin/users" element={<WithLayout><Protected roles={["ADMIN"]}><AdminUsersPage /></Protected></WithLayout>} />
    <Route path="/my-bookings" element={<WithLayout><Protected roles={["CUSTOMER"]}><BookingsPage /></Protected></WithLayout>} />
    <Route path="/bookings/:bookingId" element={<WithLayout><Protected><BookingDetailsPage /></Protected></WithLayout>} />
    <Route path="/my-payments" element={<WithLayout><Protected><PaymentsPage /></Protected></WithLayout>} />
    <Route path="/account" element={<WithLayout><Protected><AccountPage /></Protected></WithLayout>} />
    <Route path="*" element={<WithLayout><NotFound /></WithLayout>} />
  </Routes>;
}

export default function App() {
  const location = useLocation();
  const { user, token, loading } = useAuth();
  const navigate = useNavigate();
  const handled = useRef(false);
  const callback = new URLSearchParams(location.search).has("reference")
    || new URLSearchParams(location.search).has("trxref");

  useEffect(() => {
    if (loading || !callback || !user || !token || handled.current) return;
    const paymentId = sessionStorage.getItem("stayora_pending_payment");
    if (!paymentId) return;
    handled.current = true;
    sessionStorage.removeItem("stayora_pending_payment");
    api(`/payments/${paymentId}/verify`, { method: "POST", token })
      .then((result) => {
        const manualRefund = result?.data?.requiresManualRefund;
        navigate("/my-payments", { replace: true, state: { notice: manualRefund ? "Payment succeeded, but this booking needs manual refund processing. Please contact support." : "Payment verified. Your booking is confirmed.", tone: manualRefund ? "warning" : "success" } });
      })
      .catch((error) => navigate("/my-payments", { replace: true, state: { notice: error.message, tone: "error" } }));
  }, [callback, loading, user, token, navigate]);

  if (callback && !loading && !user) return <div className="callback-loading"><Alert>Sign in again to verify your payment. Your transaction can also be checked from your payment history.</Alert><a className="button button-dark" href="/auth">Sign in</a></div>;
  return <AppRoutes />;
}
