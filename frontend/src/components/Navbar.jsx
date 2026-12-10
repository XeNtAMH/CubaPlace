import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./Logo";
import { Modal } from "./Modal";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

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

  return (
    <>
    <header className="site-header">
      <div className="container nav-wrap">
        <Logo />

        <nav className={`main-nav ${open ? "is-open" : ""}`} aria-label="Principal">
          <NavLink to="/propiedades?listing_type=sale" className="nav-link">
            Comprar
          </NavLink>
          <NavLink to="/propiedades?listing_type=rent" className="nav-link">
            Alquilar
          </NavLink>
          <NavLink to="/propiedades" end className="nav-link">
            Explorar
          </NavLink>
          <NavLink to="/vender" className="nav-link nav-link-sell">
            Vender
          </NavLink>
          <NavLink to="/descargar" className="nav-link">
            Descargar
          </NavLink>

          <div className="nav-mobile-actions">
            {user ? (
              <>
                <Link to="/vender" className="btn btn-secondary btn-block">
                  Mi panel
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={handleLogout}
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-block">
                  Iniciar sesión
                </Link>
                <Link to="/registro" className="btn btn-primary btn-block">
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          {user ? (
            <details className="user-menu">
              <summary>
                <span className="avatar avatar-sm">{initials(user.display_name)}</span>
                <span className="user-menu-name">{user.display_name}</span>
                <ChevronDown size={15} />
              </summary>
              <div className="user-menu-panel">
                <div className="user-menu-head">
                  <strong>{user.display_name}</strong>
                  <span>{user.email}</span>
                </div>
                <Link to="/vender" className="user-menu-item">
                  <LayoutDashboard size={16} /> Mi panel
                </Link>
                <Link to="/vender/propiedades/nueva" className="user-menu-item">
                  <Plus size={16} /> Publicar inmueble
                </Link>
                {user.is_staff && (
                  <Link to="/admin" className="user-menu-item">
                    <ShieldCheck size={16} /> Administración
                  </Link>
                )}
                <button
                  type="button"
                  className="user-menu-item danger"
                  onClick={handleLogout}
                >
                  <LogOut size={16} /> Cerrar sesión
                </button>
              </div>
            </details>
          ) : (
            <>
              <Link to="/login" className="nav-login">
                Iniciar sesión
              </Link>
              <Link to="/registro" className="btn btn-primary btn-sm">
                Crear cuenta
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>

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
