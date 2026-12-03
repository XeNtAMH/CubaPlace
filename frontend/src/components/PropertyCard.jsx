import { Link } from "react-router-dom";
import { Bath, BedDouble, MapPin, Maximize, ShieldCheck } from "lucide-react";
import { formatMoney } from "../lib/format";
import { PropertyMedia } from "./PropertyMedia";

export function PropertyCard({ property }) {
  const isRent = property.listing_type === "rent";
  return (
    <Link to={`/propiedades/${property.slug}`} className="property-card">
      <div className="property-card-media">
        <PropertyMedia src={property.cover_url} alt={property.title} />
        <div className="property-card-chips">
          <span className="chip chip-glass">{isRent ? "Alquiler" : "En venta"}</span>
          {property.is_featured && <span className="chip chip-gold">Destacado</span>}
        </div>
      </div>
      <div className="property-card-body">
        <div className="property-card-topline">
          <span className="property-type">{property.property_type_display}</span>
          {property.owner?.is_verified && (
            <span className="verified-inline" title="Vendedor verificado">
              <ShieldCheck size={14} /> Verificado
            </span>
          )}
        </div>
        <div className="property-price">
          {formatMoney(property.price, property.currency)}
          {isRent && <span className="price-period">/mes</span>}
        </div>
        <h3>{property.title}</h3>
        <p className="property-location">
          <MapPin size={15} />
          {property.neighborhood ? `${property.neighborhood}, ` : ""}
          {property.city}
        </p>
        <div className="property-specs">
          {property.bedrooms > 0 && (
            <span>
              <BedDouble size={16} /> {property.bedrooms} hab.
            </span>
          )}
          {Number(property.bathrooms) > 0 && (
            <span>
              <Bath size={16} /> {property.bathrooms} baños
            </span>
          )}
          {property.area_m2 > 0 && (
            <span>
              <Maximize size={16} /> {property.area_m2} m²
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
