import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../lib/api";
import { usePageTitle, whatsappLink } from "../lib/format";
import { NoIndex } from "../components/Seo";

const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "5356203081";
const ACTIVATION_MESSAGE =
  "Hola, acabo de crear mi cuenta de vendedor en CubaPlace y quiero activarla. Mi correo es: ";

export default function Register() {
  usePageTitle("Crear cuenta de vendedor");
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    whatsapp: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate("/vender", { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim() || form.phone.trim(),
        password: form.password,
      });
      toast.success(
        "Cuenta creada. Contacta al administrador por WhatsApp para activar tu cuenta y poder publicar.",
      );
      navigate("/vender", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <NoIndex />
      <div className="container auth-grid">
        <aside className="auth-aside auth-aside-seller">
          <span className="eyebrow eyebrow-light">
            <CheckCircle2 size={15} /> Cuenta de vendedor
          </span>
          <h1>Prepara tus anuncios y activa tu cuenta.</h1>
          <p>
            Crea tu cuenta, guarda tus inmuebles como borradores y activa tu plan
            cuando el administrador confirme tu pago por Transfermóvil.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} /> Prepara anuncios desde el primer día
            </li>
            <li>
              <CheckCircle2 size={18} /> Paga por Transfermóvil a la tarjeta BPA
            </li>
            <li>
              <CheckCircle2 size={18} /> El administrador activa tu cuenta
            </li>
          </ul>
          <div className="auth-quote">
            <p>
              “Publiqué mi casa y en dos días recibí tres contactos interesados.”
            </p>
            <span>María F. · Vendedora en La Habana</span>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Crear cuenta</h2>
            <p>Solo para quienes venden o alquilan inmuebles.</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field">
              <span>Nombre completo *</span>
              <input
                type="text"
                required
                autoComplete="name"
                value={form.full_name}
                onChange={(event) =>
                  setForm({ ...form, full_name: event.target.value })
                }
              />
            </label>

            <label className="field">
              <span>Correo electrónico *</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Teléfono</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="+53 5XXX XXXX"
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>WhatsApp</span>
                <input
                  type="tel"
                  placeholder="Igual que el teléfono"
                  value={form.whatsapp}
                  onChange={(event) =>
                    setForm({ ...form, whatsapp: event.target.value })
                  }
                />
              </label>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Contraseña *</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  minLength={8}
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Repetir contraseña *</span>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  minLength={8}
                  value={form.confirm}
                  onChange={(event) =>
                    setForm({ ...form, confirm: event.target.value })
                  }
                />
              </label>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? "Creando cuenta..." : "Crear mi cuenta"}
              {!loading && <ArrowRight size={17} />}
            </button>

            <p className="auth-terms">
              Al registrarte aceptas los términos de uso y la política de
              privacidad de CubaPlace. Podrás cancelar cuando quieras.
            </p>
          </form>

          <div className="alert alert-info">
            <MessageCircle size={17} />
            <span>
              Después de registrarte, contacta al administrador para activar tu
              cuenta.{" "}
              <a
                href={whatsappLink(SUPPORT_WHATSAPP, ACTIVATION_MESSAGE)}
                target="_blank"
                rel="noreferrer"
              >
                Escribir por WhatsApp
              </a>
              .
            </span>
          </div>

          <p className="auth-switch">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
