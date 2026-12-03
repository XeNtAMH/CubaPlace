import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, KeyRound, LockKeyhole, TriangleAlert } from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { usePageTitle } from "../lib/format";
import { NoIndex } from "../components/Seo";

export default function ResetPassword() {
  usePageTitle("Restablecer contraseña");
  const [searchParams] = useSearchParams();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const linkIsValid = Boolean(uid && token);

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
      await api.post("/auth/password-reset/confirm/", {
        uid,
        token,
        password: form.password,
      });
      setDone(true);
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
          <span className="eyebrow eyebrow-light">Seguridad</span>
          <h1>Crea una contraseña nueva y sigue donde estabas.</h1>
          <p>
            Usa una contraseña que no reutilices en otros sitios. Tus anuncios y
            contactos se mantienen intactos.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} /> Mínimo 8 caracteres
            </li>
            <li>
              <CheckCircle2 size={18} /> Evita contraseñas comunes
            </li>
            <li>
              <CheckCircle2 size={18} /> El enlace caduca por seguridad
            </li>
          </ul>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Nueva contraseña</h2>
            <p>Elige una contraseña segura para tu cuenta.</p>
          </div>

          {!linkIsValid ? (
            <div className="verify-state verify-error">
              <span className="verify-icon">
                <TriangleAlert size={26} />
              </span>
              <h3>Enlace incompleto</h3>
              <p>
                Este enlace no es válido. Solicita uno nuevo desde la pantalla de
                recuperación.
              </p>
              <Link to="/recuperar-contrasena" className="btn btn-primary btn-block">
                Solicitar otro enlace
              </Link>
            </div>
          ) : done ? (
            <div className="verify-state verify-success">
              <span className="verify-icon">
                <CheckCircle2 size={26} />
              </span>
              <h3>Contraseña actualizada</h3>
              <p>Ya puedes iniciar sesión con tu nueva contraseña.</p>
              <Link to="/login" className="btn btn-primary btn-block">
                Iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="auth-form">
              <label className="field">
                <span>Nueva contraseña</span>
                <div className="input-with-icon">
                  <LockKeyhole size={16} />
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) =>
                      setForm({ ...form, password: event.target.value })
                    }
                  />
                </div>
              </label>

              <label className="field">
                <span>Repetir contraseña</span>
                <div className="input-with-icon">
                  <KeyRound size={16} />
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={form.confirm}
                    onChange={(event) =>
                      setForm({ ...form, confirm: event.target.value })
                    }
                  />
                </div>
              </label>

              {error && <div className="alert alert-error">{error}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading}
              >
                {loading ? "Guardando..." : "Guardar contraseña"}
              </button>
            </form>
          )}

          <p className="auth-switch">
            <Link to="/login">Volver al inicio de sesión</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
