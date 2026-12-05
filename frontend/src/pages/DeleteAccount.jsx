import { Link } from "react-router-dom";
import { Mail, Trash2 } from "lucide-react";
import { usePageTitle } from "../lib/format";

const SUPPORT_EMAIL = "pedroglzzz08@gmail.com";

export default function DeleteAccount() {
  usePageTitle("Eliminar mi cuenta");

  return (
    <section className="section">
      <div className="container legal-page">
        <div className="legal-head">
          <span className="eyebrow">
            <Trash2 size={14} /> Tu cuenta, tus datos
          </span>
          <h1>Eliminar mi cuenta</h1>
          <p>Puedes solicitar la eliminación de tu cuenta y de tus datos personales en cualquier momento.</p>
          <p>
            Si usas la aplicación, también puedes eliminarla directamente desde
            tu panel de vendedor, en la sección «Mi cuenta».
          </p>
        </div>

        <article className="panel legal-content">
          <h2>Cómo solicitarlo</h2>
          <ol className="legal-steps">
            <li>
              Escríbenos desde el correo con el que te registraste a{" "}
              <a href={`mailto:${SUPPORT_EMAIL}?subject=Eliminar%20mi%20cuenta%20de%20CubaPlace`}>
                {SUPPORT_EMAIL}
              </a>
              .
            </li>
            <li>Usa el asunto «Eliminar mi cuenta de CubaPlace».</li>
            <li>
              Indica tu nombre y el correo de la cuenta. No necesitas enviar tu
              contraseña ni documentos.
            </li>
          </ol>

          <p className="legal-action">
            <a
              className="btn btn-primary"
              href={`mailto:${SUPPORT_EMAIL}?subject=Eliminar%20mi%20cuenta%20de%20CubaPlace`}
            >
              <Mail size={16} /> Solicitar eliminación por correo
            </a>
          </p>

          <h2>Qué eliminamos</h2>
          <ul>
            <li>Tu cuenta y tus datos de acceso.</li>
            <li>Los anuncios que hayas publicado y sus fotografías.</li>
            <li>Los datos de contacto asociados a tu perfil.</li>
          </ul>

          <h2>Qué podemos conservar</h2>
          <p>
            Algunos registros pueden conservarse durante el plazo necesario para
            cumplir obligaciones legales, resolver reclamaciones o prevenir
            fraudes. Cuando ya no sean necesarios, se eliminan o se anonimizan.
          </p>

          <h2>Plazo</h2>
          <p>
            Atenderemos la solicitud en un plazo razonable y, como máximo, en 30
            días. Te confirmaremos por correo cuando la cuenta haya sido
            eliminada.
          </p>

          <p className="legal-back">
            <Link to="/privacidad">Ver política de privacidad</Link>
            <span aria-hidden="true"> · </span>
            <Link to="/">Volver al inicio</Link>
          </p>
        </article>
      </div>
    </section>
  );
}
