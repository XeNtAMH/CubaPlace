import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MailCheck, TriangleAlert } from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { usePageTitle } from "../lib/format";
import { NoIndex } from "../components/Seo";

export default function VerifyEmail() {
  usePageTitle("Verificar correo");
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Estamos confirmando tu correo...");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!uid || !token) {
      setStatus("error");
      setMessage("El enlace de verificación está incompleto.");
      return;
    }

    api
      .post("/auth/verify-email/", { uid, token })
      .then(async (response) => {
        setStatus("success");
        setMessage(
          response.data.detail || "Tu correo quedó verificado correctamente.",
        );
        if (user) {
          try {
            await refreshUser();
          } catch {
            // La verificación ya se completó; refrescar el perfil es opcional.
          }
        }
      })
      .catch((error) => {
        setStatus("error");
        setMessage(
          getErrorMessage(
            error,
            "No pudimos verificar tu correo. Solicita un enlace nuevo.",
          ),
        );
      });
  }, [uid, token, user, refreshUser]);

  return (
    <div className="auth-page">
      <NoIndex />
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="eyebrow eyebrow-light">Un paso más</span>
          <h1>Confirma tu correo y empieza a publicar.</h1>
          <p>
            La verificación protege tu cuenta y nos permite enviarte avisos
            importantes sobre tus anuncios y tu suscripción.
          </p>
          <ul className="auth-benefits">
            <li>
              <CheckCircle2 size={18} /> Publica anuncios en el catálogo
            </li>
            <li>
              <CheckCircle2 size={18} /> Recupera tu contraseña cuando lo necesites
            </li>
            <li>
              <CheckCircle2 size={18} /> Recibe avisos de tu suscripción
            </li>
          </ul>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Verificación de correo</h2>
            <p>Estamos comprobando tu enlace.</p>
          </div>

          <div className={`verify-state verify-${status}`}>
            <span className="verify-icon">
              {status === "success" ? (
                <MailCheck size={26} />
              ) : status === "error" ? (
                <TriangleAlert size={26} />
              ) : (
                <MailCheck size={26} />
              )}
            </span>
            <h3>
              {status === "success"
                ? "¡Correo verificado!"
                : status === "error"
                  ? "No pudimos verificar el correo"
                  : "Verificando..."}
            </h3>
            <p>{message}</p>
          </div>

          <div className="auth-actions">
            {user ? (
              <Link to="/vender" className="btn btn-primary btn-block">
                Ir a mi panel
              </Link>
            ) : (
              <Link to="/login" className="btn btn-primary btn-block">
                Iniciar sesión
              </Link>
            )}
            {status === "error" && (
              <Link to="/login" className="btn btn-ghost btn-block">
                Volver al inicio de sesión
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
