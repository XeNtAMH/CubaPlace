import { Link } from "react-router-dom";
import { ArrowLeft, Mail, MessageCircle, ShieldCheck } from "lucide-react";
import { usePageTitle, whatsappLink } from "../lib/format";
import { NoIndex } from "../components/Seo";

const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "5356203081";
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "pedroglzzz08@gmail.com";

const WHATSAPP_MESSAGE =
  "Hola, olvidé mi contraseña de CubaPlace y necesito restablecerla. Mi correo de registro es: ";

export default function ForgotPassword() {
  usePageTitle("Recuperar contraseña");
  const waLink = whatsappLink(SUPPORT_WHATSAPP, WHATSAPP_MESSAGE);

  return (
    <div className="auth-page">
      <NoIndex />
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="eyebrow eyebrow-light">Recupera tu acceso</span>
          <h1>Vuelve a tu panel sin perder tu cartera.</h1>
          <p>
            Por seguridad, el restablecimiento de contraseña lo gestiona
            directamente el administrador de CubaPlace. No enviamos enlaces
            automáticos por correo.
          </p>
          <ul className="auth-benefits">
            <li>
              <ShieldCheck size={18} /> Solo el administrador puede asignar una
              nueva contraseña
            </li>
            <li>
              <ShieldCheck size={18} /> No afecta tus anuncios ni tu plan
            </li>
            <li>
              <ShieldCheck size={18} /> Te pediremos verificar tu identidad
            </li>
          </ul>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <h2>Contacta al administrador</h2>
            <p>
              Escríbenos por WhatsApp o correo desde el mismo correo con el que
              te registraste.
            </p>
          </div>

          <div className="auth-form">
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp btn-block"
            >
              <MessageCircle size={17} /> Escribir por WhatsApp
            </a>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=Restablecer%20contrase%C3%B1a%20de%20CubaPlace`}
              className="btn btn-secondary btn-block"
            >
              <Mail size={16} /> {SUPPORT_EMAIL}
            </a>

            <ol className="legal-steps">
              <li>Indica tu nombre y el correo con el que te registraste.</li>
              <li>El administrador verificará tu identidad.</li>
              <li>
                Te entregará una contraseña temporal. Al entrar, cámbiala desde
                tu perfil.
              </li>
            </ol>

            <p className="auth-terms">
              Nunca compartas tu contraseña actual con nadie. El administrador
              solo necesita tu correo para ayudarte.
            </p>
          </div>

          <p className="auth-switch">
            <Link to="/login">
              <ArrowLeft size={14} /> Volver al inicio de sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
