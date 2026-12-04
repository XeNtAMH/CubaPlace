import { Route, Routes } from "react-router-dom";
import { PublicLayout } from "./components/PublicLayout";
import { ProtectedRoute, AdminRoute } from "./components/ProtectedRoute";
import { DashboardLayout } from "./components/DashboardLayout";
import Home from "./pages/Home";
import Listings from "./pages/Listings";
import PropertyDetail from "./pages/PropertyDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import Privacy from "./pages/Privacy";
import DeleteAccount from "./pages/DeleteAccount";
import NotFound from "./pages/NotFound";
import SellerDashboard from "./pages/seller/Dashboard";
import MyProperties from "./pages/seller/MyProperties";
import PropertyForm from "./pages/seller/PropertyForm";
import SellerLeads from "./pages/seller/Leads";
import Subscription from "./pages/seller/Subscription";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminSellers from "./pages/admin/AdminSellers";
import AdminProperties from "./pages/admin/AdminProperties";
import AdminLeads from "./pages/admin/AdminLeads";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="propiedades" element={<Listings />} />
        <Route path="propiedades/:slug" element={<PropertyDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Register />} />
        <Route path="recuperar-contrasena" element={<ForgotPassword />} />
        <Route path="restablecer-contrasena" element={<ResetPassword />} />
        <Route path="verificar-correo" element={<VerifyEmail />} />
        <Route path="privacidad" element={<Privacy />} />
        <Route path="eliminar-cuenta" element={<DeleteAccount />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="vender"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SellerDashboard />} />
        <Route path="propiedades" element={<MyProperties />} />
        <Route path="propiedades/nueva" element={<PropertyForm />} />
        <Route path="propiedades/:id/editar" element={<PropertyForm />} />
        <Route path="leads" element={<SellerLeads />} />
        <Route path="suscripcion" element={<Subscription />} />
      </Route>

      <Route
        path="admin"
        element={
          <AdminRoute>
            <DashboardLayout admin />
          </AdminRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="vendedores" element={<AdminSellers />} />
        <Route path="propiedades" element={<AdminProperties />} />
        <Route path="leads" element={<AdminLeads />} />
      </Route>
    </Routes>
  );
}
