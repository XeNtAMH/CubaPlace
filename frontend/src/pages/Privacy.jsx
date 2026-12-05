import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { usePageTitle } from "../lib/format";

export default function Privacy() {
  usePageTitle("Política de privacidad");

  return (
    <section className="section">
      <div className="container legal-page">
        <div className="legal-head">
          <span className="eyebrow">
            <ShieldCheck size={14} /> Transparencia
          </span>
          <h1>Política de privacidad</h1>
          <p>Última actualización: 4 de diciembre de 2026.</p>
        </div>

        <article className="panel legal-content">
          <h2>1. Quién trata tus datos</h2>
          <p>
            CubaPlace es el responsable del tratamiento de los datos personales
            que se recogen en esta plataforma. Para cualquier consulta puedes
            escribir a{" "}
            <a href="mailto:pedroglzzz08@gmail.com">pedroglzzz08@gmail.com</a>.
          </p>

          <h2>2. Qué datos recogemos</h2>
          <ul>
            <li>
              Datos de cuenta: nombre, correo electrónico, teléfono, WhatsApp y
              contraseña cifrada.
            </li>
            <li>
              Datos de los anuncios: descripción, dirección, municipio,
              provincia, precio y fotografías del inmueble.
            </li>
            <li>
              Mensajes que un comprador envía a un vendedor a través de los
              formularios de contacto.
            </li>
            <li>
              Datos técnicos necesarios para operar el servicio: dirección IP,
              fecha y hora de acceso, tipo de dispositivo y registros de
              seguridad.
            </li>
            <li>
              Datos de suscripción: plan contratado, estado y fecha de
              vencimiento. CubaPlace no registra pagos, importes, referencias ni
              números de tarjeta.
            </li>
          </ul>

          <h2>3. Para qué usamos los datos</h2>
          <ul>
            <li>Crear y mantener tu cuenta y autenticar tu acceso.</li>
            <li>Publicar y mostrar los anuncios que creas.</li>
            <li>Poner en contacto a compradores y vendedores.</li>
            <li>
              Gestionar la activación de la cuenta, la suscripción, el soporte y
              la seguridad de la plataforma.
            </li>
            <li>Cumplir obligaciones legales y prevenir fraudes o abusos.</li>
          </ul>

          <h2>4. Con quién compartimos los datos</h2>
          <p>
            No vendemos tus datos. Usamos proveedores que prestan servicios
            técnicos necesarios para el funcionamiento de CubaPlace:
          </p>
          <ul>
            <li>Supabase, para la base de datos y el almacenamiento de imágenes.</li>
            <li>Render, para alojar el backend y la API.</li>
            <li>Cloudflare, para servir el sitio web y proteger el tráfico.</li>
          </ul>
          <p>
            Si descargas la aplicación desde Google Play, Google puede tratar
            datos técnicos propios de la tienda conforme a su propia política.
          </p>
          <p>
            Estos proveedores pueden tratar datos fuera de Cuba. Lo hacemos con
            medidas contractuales y técnicas razonables para proteger la
            información.
          </p>

          <h2>5. Pagos</h2>
          <p>
            CubaPlace no procesa pagos dentro de la aplicación. La coordinación
            del pago de los planes se realiza fuera de la plataforma, por
            Transfermóvil u otro medio acordado con el administrador. No
            almacenamos números de tarjetas, cuentas bancarias ni comprobantes de
            pago.
          </p>

          <h2>6. Cookies y almacenamiento local</h2>
          <p>
            Usamos almacenamiento local del navegador o de la app para guardar
            los tokens de sesión y mantener tu cuenta iniciada. No usamos cookies
            publicitarias ni vendemos perfiles de usuarios.
          </p>

          <h2>7. Conservación</h2>
          <p>
            Conservamos los datos mientras tu cuenta esté activa o mientras sean
            necesarios para prestar el servicio. Puedes eliminar tu cuenta
            directamente desde el panel de vendedor de la aplicación, desde la
            página <Link to="/eliminar-cuenta">Eliminar mi cuenta</Link> o
            escribiendo a nuestro correo de soporte. Algunos datos pueden
            conservarse durante el plazo necesario para cumplir obligaciones
            legales o resolver reclamaciones.
          </p>

          <h2>8. Tus derechos</h2>
          <p>
            Puedes solicitar acceso, rectificación, actualización o eliminación de
            tus datos, así como oponerte a determinados tratamientos. Escríbenos a{" "}
            <a href="mailto:pedroglzzz08@gmail.com">pedroglzzz08@gmail.com</a> y
            atenderemos la solicitud en un plazo razonable.
          </p>

          <h2>9. Seguridad</h2>
          <p>
            Aplicamos medidas técnicas y organizativas para proteger la
            información, incluyendo cifrado en tránsito, contraseñas con hash,
            control de acceso y activación manual de cuentas. Ningún sistema es
            completamente infalible, pero trabajamos para reducir riesgos.
          </p>

          <h2>10. Menores de edad</h2>
          <p>
            CubaPlace está dirigido a personas mayores de 18 años. No recogemos
            conscientemente datos de menores. Si detectamos una cuenta de un
            menor, podremos suspenderla o eliminarla.
          </p>

          <h2>11. Cambios en esta política</h2>
          <p>
            Podemos actualizar esta política para reflejar cambios en el servicio
            o en la ley. Publicaremos la versión vigente en esta misma página con
            su fecha de actualización.
          </p>

          <p className="legal-back">
            <Link to="/">Volver al inicio</Link>
          </p>
        </article>
      </div>
    </section>
  );
}
