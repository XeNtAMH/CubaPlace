import { Link } from "react-router-dom";
import { Home } from "lucide-react";

export function Logo({ light = false, to = "/" }) {
  return (
    <Link
      to={to}
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="CubaPlace, ir al inicio"
    >
      <span className="brand-mark">
        <Home size={18} strokeWidth={2.4} />
      </span>
      <span className="brand-text">
        Cuba<span>Place</span>
      </span>
    </Link>
  );
}
