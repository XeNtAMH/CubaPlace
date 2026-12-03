import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  CreditCard,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  MailWarning,
  Menu,
  MessageSquare,
  Plus,
  PlusCircle,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Logo } from "./Logo";
import { Badge } from "./Badge";
import { Modal } from "./Modal";
import { NoIndex } from "./Seo";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const sellerNav = [
  { to: "/vender", end: true, label: "Resumen", icon: LayoutDashboard },
  { to: "/vender/propiedades", label: "Mis anuncios", icon: Building2 },
  { to: "/vender/propiedades/nueva", label: "Publicar inmueble", icon: PlusCircle },
  { to: "/vender/leads", label: "Contactos", icon: Inbox },
  { to: "/vender/suscripcion", label: "Suscripción", icon: CreditCard },
];

const adminNav = [
  { to: "/admin", end: true, label: "Resumen", icon: LayoutDashboard },
  { to: "/admin/vendedores", label: "Vendedores", icon: Users },
  { to: "/admin/propiedades", label: "Anuncios", icon: Building2 },
  { to: "/admin/leads", label: "Contactos", icon: MessageSquare },
];

export function DashboardLayout({ admin = false }) {
  const { user, logout, refreshUser } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [resending, setResending] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const navItems = admin ? adminNav : sellerNav;
  const subscription = user?.subscription;
  const subTone = !subscription
    ? "neutral"
    : subscription.has_access
      ? "success"
      : "danger";
  const subLabel = admin
    ? "Administrador"
    : !subscription
      ? "Sin plan"
      : subscription.has_access
        ? `Plan ${subscription.plan_name}`
        : "Suscripción vencida";

  const handleLogout = () => {
    setOpen(false);
    setShowLogout(true);
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/");
    } finally {
      setLoggingOut(false);
      setShowLogout(false);
    }
  };

  const resendVerification = async () => {
    setResending(true);
    try {
      const { data } = await api.post("/auth/resend-verification/");
      toast.success(data.detail || "Te enviamos un nuevo enlace de verificación.");
      await refreshUser();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
    <NoIndex />
    <div className="dash-shell">
      <aside className={`dash-sidebar ${open ? "is-open" : ""}`}>
        <div className="dash-sidebar-head">
          <Logo light to={admin ? "/admin" : "/vender"} />
          <button
            type="button"
            className="icon-btn dash-close"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        <div className="dash-user">
          <span className="avatar">{initials(user?.display_name)}</span>
          <div className="dash-user-info">
            <strong>{user?.display_name}</strong>
            <span>{user?.email}</span>
          </div>
          <Badge tone={admin ? "info" : subTone}>{subLabel}</Badge>
        </div>

        <nav className="dash-nav" aria-label="Panel">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `dash-link ${isActive ? "is-active" : ""}`}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="dash-sidebar-foot">
          {admin && (
            <Link to="/vender" className="dash-foot-link">
              <Building2 size={17} /> Panel de vendedor
            </Link>
          )}
          {!admin && user?.is_staff && (
            <Link to="/admin" className="dash-foot-link">
              <ShieldCheck size={17} /> Volver a administración
            </Link>
          )}
          <Link to="/" className="dash-foot-link">
            <ExternalLink size={17} /> Ver el sitio
          </Link>
          <button type="button" className="dash-foot-link" onClick={handleLogout}>
            <LogOut size={17} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          className="dash-overlay"
          onClick={() => setOpen(false)}
          aria-label="Cerrar menú"
        />
      )}

      <div className="dash-main">
        <header className="dash-topbar">
          <button
            type="button"
            className="icon-btn dash-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu size={20} />
          </button>
          <div className="dash-topbar-title">
            {admin ? (
              <>
                <ShieldCheck size={17} /> Administración CubaPlace
              </>
            ) : (
              "Panel de vendedor"
            )}
          </div>
          {admin ? (
            <Link to="/admin/vendedores" className="btn btn-secondary btn-sm">
              <Users size={16} /> Gestionar vendedores
            </Link>
          ) : (
            <Link to="/vender/propiedades/nueva" className="btn btn-primary btn-sm">
              <Plus size={16} /> Publicar
            </Link>
          )}
        </header>
        <div className="dash-content">
          {!admin && user && !user.email_verified && (
            <div className="banner banner-warning">
              <span className="banner-icon">
                <MailWarning size={20} />
              </span>
              <div>
                <strong>Verifica tu correo electrónico</strong>
                <p>
                  Confirma tu dirección para poder publicar anuncios. Mientras
                  tanto puedes crear y guardar borradores.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={resendVerification}
                disabled={resending}
              >
                {resending ? "Enviando..." : "Reenviar correo"}
              </button>
            </div>
          )}
          <Outlet />
        </div>
      </div>
    </div>

    <Modal
      open={showLogout}
      onClose={() => setShowLogout(false)}
      title="Cerrar sesión"
      description="¿Seguro que quieres salir de tu cuenta?"
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowLogout(false)}
            disabled={loggingOut}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={confirmLogout}
            disabled={loggingOut}
          >
            {loggingOut ? "Cerrando..." : "Sí, cerrar sesión"}
          </button>
        </>
      }
    >
      <p className="modal-note">
        Podrás volver a entrar cuando quieras con tu correo y contraseña.
      </p>
    </Modal>
    </>
  );
}
