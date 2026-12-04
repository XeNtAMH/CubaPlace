import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, KeyRound, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/api";
import { usePageTitle } from "../lib/format";
import { NoIndex } from "../components/Seo";

export default function Login() {
  usePageTitle("Iniciar sesión");
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const redirectTo = location.state?.from?.pathname || "/vender";

  useEffect(() => {
    if (user) navigate(user.is_staff && redirectTo === "/vender" ? "/admin" : redirectTo, { replace: true });
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const loggedUser = await login(form.email.trim(), form.password);
      navigate(
        loggedUser.is_staff && redirectTo === "/vender" ? "/admin" : redirectTo,
        { replace: true },
      );
    } catch (err) {
      setError(getErrorMessage(err, "Correo o contraseña incorrectos."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <NoIndex />
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="eyebrow eyebrow-light">Bienvenido de vuelta</span>
          <h1>Tu cartera inmobiliaria, en un solo lugar.</h1>
          <p>
            Gestiona anuncios, recibe contactos y mantén tus publicaciones
            visibles para miles de interesados.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} /> Publica y edita tus inmuebles
            </li>
            <li>
              <CheckCircle2 size={18} /> Recibe contactos directos
            </li>
            <li>
              <CheckCircle2 size={18} /> Controla tu suscripción
            </li>
          </ul>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Iniciar sesión</h2>
            <p>Accede a tu panel de vendedor.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field">
              <span>Correo electrónico</span>
              <div className="input-with-icon">
                <Mail size={16} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />
              </div>
            </label>

            <label className="field">
              <span>Contraseña</span>
              <div className="input-with-icon">
                <KeyRound size={16} />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
              </div>
            </label>

            <p className="auth-forgot">
              <Link to="/recuperar-contrasena">
                ¿Olvidaste tu contraseña? Contacta al administrador
              </Link>
            </p>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? "Entrando..." : "Entrar a mi panel"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch">
            ¿No tienes cuenta? <Link to="/registro">Crea tu cuenta</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
