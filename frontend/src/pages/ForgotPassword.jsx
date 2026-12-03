import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, Mail, Send } from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { usePageTitle } from "../lib/format";
import { NoIndex } from "../components/Seo";

export default function ForgotPassword() {
  usePageTitle("Recuperar contraseña");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/password-reset/", { email: email.trim() });
      setSent(true);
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
        <aside className="auth-aside">
          <span className="eyebrow eyebrow-light">Recupera tu acceso</span>
          <h1>Vuelve a tu panel sin perder tu cartera.</h1>
          <p>
            Te enviaremos un enlace seguro a tu correo para que puedas crear una
            contraseña nueva.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} /> Enlace válido por tiempo limitado
            </li>
            <li>
              <CheckCircle2 size={18} /> No afecta tus anuncios ni tu plan
            </li>
            <li>
              <CheckCircle2 size={18} /> Puedes solicitar otro si expira
            </li>
          </ul>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Recuperar contraseña</h2>
            <p>Escribe el correo con el que te registraste.</p>
          </div>

          {sent ? (
            <div className="verify-state verify-success">
              <span className="verify-icon">
                <Mail size={26} />
              </span>
              <h3>Revisa tu correo</h3>
              <p>
                Si existe una cuenta con <strong>{email}</strong>, te enviamos un
                enlace para restablecer la contraseña. Revisa también la carpeta
                de spam.
              </p>
              <Link to="/login" className="btn btn-primary btn-block">
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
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
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
              </label>

              {error && <div className="alert alert-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
                {loading ? "Enviando..." : "Enviar enlace"}
                {!loading && <Send size={16} />}
              </button>
            </form>
          )}

          <p className="auth-switch">
            <Link to="/login">
              <ArrowLeft size={14} /> Volver al inicio de sesión
            </Link>
          </p>

          <p className="auth-terms">
            <KeyRound size={13} /> Por seguridad, nunca compartas este enlace con
            nadie.
          </p>
        </div>
      </div>
    </div>
  );
}
