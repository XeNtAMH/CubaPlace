import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { PageLoading } from "./Spinner";

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoading label="Comprobando tu sesión..." />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoading label="Comprobando permisos..." />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (!user.is_staff) {
    return <Navigate to="/vender" replace />;
  }
  return children;
}
