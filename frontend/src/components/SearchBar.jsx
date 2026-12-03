import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import { PROPERTY_TYPES } from "../lib/constants";

export function SearchBar({ compact = false }) {
  const navigate = useNavigate();
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (type) params.set("property_type", type);
    if (maxPrice) params.set("max_price", maxPrice);
    navigate(`/propiedades?${params.toString()}`);
  };

  return (
    <form className={`search-bar ${compact ? "search-bar-compact" : ""}`} onSubmit={handleSubmit}>
      <label className="search-field">
        <span>Ubicación</span>
        <div className="search-control">
          <MapPin size={17} />
          <input
            type="text"
            placeholder="Ciudad o reparto"
            value={city}
            onChange={(event) => setCity(event.target.value)}
          />
        </div>
      </label>

      <label className="search-field">
        <span>Tipo de inmueble</span>
        <div className="search-control">
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">Todos</option>
            {PROPERTY_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </label>

      <label className="search-field">
        <span>Presupuesto máximo</span>
        <div className="search-control">
          <input
            type="number"
            min="0"
            placeholder="Ej. 100000"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
          />
        </div>
      </label>

      <button type="submit" className="btn btn-accent search-submit">
        <Search size={18} />
        Buscar
      </button>
    </form>
  );
}
