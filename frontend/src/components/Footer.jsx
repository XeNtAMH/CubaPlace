import { Link } from "react-router-dom";
import { Mail, MessageCircle } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo light />
          <p>
            El marketplace inmobiliario de Cuba. Anuncios claros, contacto
            directo y herramientas para vendedores y agencias.
          </p>
          <div className="footer-social">
            <a href="mailto:soporte@cubaplace.app" aria-label="Correo">
              <Mail size={18} />
            </a>
            <a
              href="https://wa.me/5355550000"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <MessageCircle size={18} />
            </a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Explorar</h4>
          <Link to="/propiedades?listing_type=sale">Comprar</Link>
          <Link to="/propiedades?listing_type=rent">Alquilar</Link>
          <Link to="/propiedades">Todos los inmuebles</Link>
        </div>

        <div className="footer-col">
          <h4>Para vendedores</h4>
          <Link to="/registro">Crear cuenta</Link>
          <Link to="/vender">Mi panel</Link>
          <Link to="/vender/suscripcion">Planes y precios</Link>
        </div>

        <div className="footer-col">
          <h4>Contacto</h4>
          <a href="mailto:soporte@cubaplace.app">soporte@cubaplace.app</a>
          <a href="https://wa.me/5355550000" target="_blank" rel="noreferrer">
            WhatsApp +53 5555 0000
          </a>
          <span className="footer-note">Lun–Vie · 9:00 a 17:00</span>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} CubaPlace. Todos los derechos reservados.</span>
        <span className="footer-legal">
          <Link to="/privacidad">Privacidad</Link>
          <Link to="/eliminar-cuenta">Eliminar cuenta</Link>
          <span>Hecho con cariño en Cuba 🇨🇺</span>
        </span>
      </div>
    </footer>
  );
}
