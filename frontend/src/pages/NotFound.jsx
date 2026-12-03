import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { usePageTitle } from "../lib/format";
import { NoIndex } from "../components/Seo";

export default function NotFound() {
  usePageTitle("Página no encontrada");
  return (
    <div className="container section">
      <NoIndex />
      <div className="empty-state not-found">
        <span className="empty-icon">
          <Compass size={28} />
        </span>
        <h1>404</h1>
        <h2>Esta página no existe</h2>
        <p>Puede que el enlace haya cambiado o que el inmueble ya no esté disponible.</p>
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
