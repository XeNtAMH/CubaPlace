import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Eye,
  MapPin,
  Maximize,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Trees,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import {
  formatDate,
  formatMoney,
  phoneLink,
  timeAgo,
  whatsappLink,
} from "../lib/format";
import { PropertyMedia } from "../components/PropertyMedia";
import { PropertyCard } from "../components/PropertyCard";
import { Seo } from "../components/Seo";
import { PageLoading } from "../components/Spinner";
import { Badge } from "../components/Badge";
import { useToast } from "../context/ToastContext";

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function PropertyDetail() {
  const { slug } = useParams();
  const toast = useToast();
  const [property, setProperty] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
    website: "",
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setProperty(null);
    setSimilar([]);
    setActiveImage(0);
    setSent(false);

    api
      .get(`/properties/${slug}/`)
      .then((response) => {
        if (!active) return;
        setProperty(response.data);
        const city = response.data.city;
        return api
          .get("/properties/", { params: { city, page_size: 4 } })
          .then((similarResponse) => {
            if (!active) return;
            const items = (similarResponse.data.results || []).filter(
              (item) => item.slug !== response.data.slug,
            );
            setSimilar(items.slice(0, 3));
          });
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const gallery = useMemo(() => {
    if (!property) return [];
    const images = (property.images || []).map((image) => image.url);
    const all = property.cover_url ? [property.cover_url, ...images] : images;
    return Array.from(new Set(all));
  }, [property]);

  useEffect(() => {
    if (!lightbox) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowRight") {
        setActiveImage((index) => (index + 1) % gallery.length);
      }
      if (event.key === "ArrowLeft") {
        setActiveImage((index) => (index - 1 + gallery.length) % gallery.length);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [lightbox, gallery.length]);

  if (loading) return <PageLoading label="Cargando inmueble..." />;

  if (error || !property) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h2>No pudimos mostrar este inmueble</h2>
          <p>{error || "Puede que ya no esté disponible."}</p>
          <Link to="/propiedades" className="btn btn-primary">
            <ArrowLeft size={16} /> Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  const isRent = property.listing_type === "rent";
  const wa = whatsappLink(
    property.contact_whatsapp,
    `Hola, vi "${property.title}" en CubaPlace y me interesa. ¿Sigue disponible?`,
  );
  const tel = phoneLink(property.contact_phone);

  const handleContact = async (event) => {
    event.preventDefault();
    setSending(true);
    setFormError("");
    try {
      await api.post(`/properties/${property.slug}/contact/`, form);
      setSent(true);
      setForm({ name: "", phone: "", email: "", message: "", website: "" });
      toast.success("Mensaje enviado al vendedor.");
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: property.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Enlace copiado.");
      }
    } catch {
      // El usuario canceló o el navegador no permite compartir.
    }
  };

  const mapSrc =
    property.latitude && property.longitude
      ? `https://www.openstreetmap.org/export/embed.html?bbox=${
          Number(property.longitude) - 0.012
        },${Number(property.latitude) - 0.008},${
          Number(property.longitude) + 0.012
        },${Number(property.latitude) + 0.008}&layer=mapnik&marker=${
          property.latitude
        },${property.longitude}`
      : null;

  return (
    <div className="detail-page">
      <Seo
        title={property.title}
        description={
          property.description
            ? property.description.slice(0, 155)
            : `${property.property_type_display} en ${property.city}, Cuba.`
        }
        path={`/propiedades/${property.slug}`}
        image={property.cover_url}
        type="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "RealEstateListing",
          name: property.title,
          description: property.description,
          url: `${window.location.origin}/propiedades/${property.slug}`,
          ...(property.cover_url ? { image: property.cover_url } : {}),
          ...(property.published_at ? { datePosted: property.published_at } : {}),
          address: {
            "@type": "PostalAddress",
            streetAddress: property.address,
            addressLocality: property.city,
            addressRegion: property.province,
            addressCountry: "CU",
          },
          offers: {
            "@type": "Offer",
            price: property.price,
            priceCurrency: property.currency,
            availability: "https://schema.org/InStock",
          },
        }}
      />
      <div className="container">
        <nav className="breadcrumb" aria-label="Migas de pan">
          <Link to="/">Inicio</Link>
          <span>/</span>
          <Link to="/propiedades">Inmuebles</Link>
          <span>/</span>
          <span>{property.title}</span>
        </nav>

        <header className="detail-head">
          <div className="detail-head-main">
            <div className="detail-chips">
              <Badge tone="info">{property.property_type_display}</Badge>
              <Badge tone="neutral">{isRent ? "Alquiler" : "Venta"}</Badge>
              {property.is_featured && <Badge tone="warning">Destacado</Badge>}
              <span className="detail-views">
                <Eye size={14} /> {property.views_count} visitas
              </span>
            </div>
            <h1>{property.title}</h1>
            <p className="detail-location">
              <MapPin size={17} />
              {property.address}
              {property.neighborhood ? `, ${property.neighborhood}` : ""},{" "}
              {property.city}, {property.province}
            </p>
          </div>
          <div className="detail-price-block">
            <span className="detail-price">
              {formatMoney(property.price, property.currency)}
              {isRent && <small>/mes</small>}
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleShare}>
              <Share2 size={16} /> Compartir
            </button>
          </div>
        </header>

        <section className="detail-gallery">
          <button
            type="button"
            className="gallery-main"
            onClick={() => gallery.length && setLightbox(true)}
            aria-label="Ampliar foto"
          >
            {gallery.length ? (
              <img src={gallery[activeImage]} alt={property.title} />
            ) : (
              <PropertyMedia alt={property.title} />
            )}
            {gallery.length > 0 && (
              <span className="gallery-expand">
                <Expand size={16} /> Ver galería ({gallery.length})
              </span>
            )}
          </button>

          {gallery.length > 1 && (
            <div className="gallery-thumbs">
              {gallery.slice(0, 5).map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`gallery-thumb ${index === activeImage ? "is-active" : ""}`}
                  onClick={() => setActiveImage(index)}
                >
                  <img src={image} alt={`${property.title} ${index + 1}`} />
                  {index === 4 && gallery.length > 5 && (
                    <span className="gallery-more">+{gallery.length - 5}</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="detail-layout">
          <div className="detail-body">
            <section className="detail-block">
              <h2>Sobre este inmueble</h2>
              <p className="detail-description">{property.description}</p>
            </section>

            <section className="detail-block">
              <h2>Características</h2>
              <div className="detail-specs">
                {property.bedrooms > 0 && (
                  <div>
                    <BedDouble size={20} />
                    <strong>{property.bedrooms}</strong>
                    <span>Habitaciones</span>
                  </div>
                )}
                {Number(property.bathrooms) > 0 && (
                  <div>
                    <Bath size={20} />
                    <strong>{property.bathrooms}</strong>
                    <span>Baños</span>
                  </div>
                )}
                {property.area_m2 > 0 && (
                  <div>
                    <Maximize size={20} />
                    <strong>{property.area_m2} m²</strong>
                    <span>Superficie</span>
                  </div>
                )}
                {property.land_m2 > 0 && (
                  <div>
                    <Trees size={20} />
                    <strong>{property.land_m2} m²</strong>
                    <span>Terreno</span>
                  </div>
                )}
                {property.parking_spaces > 0 && (
                  <div>
                    <Car size={20} />
                    <strong>{property.parking_spaces}</strong>
                    <span>Parqueo</span>
                  </div>
                )}
                {property.year_built && (
                  <div>
                    <Calendar size={20} />
                    <strong>{property.year_built}</strong>
                    <span>Año de construcción</span>
                  </div>
                )}
              </div>
            </section>

            {property.amenities?.length > 0 && (
              <section className="detail-block">
                <h2>Comodidades</h2>
                <ul className="amenities-list">
                  {property.amenities.map((amenity) => (
                    <li key={amenity}>
                      <Check size={15} /> {amenity}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="detail-block">
              <h2>Ubicación</h2>
              <div className="detail-address">
                <MapPin size={18} />
                <div>
                  <strong>{property.address}</strong>
                  <span>
                    {property.neighborhood ? `${property.neighborhood}, ` : ""}
                    {property.city}, {property.province}, {property.country}
                  </span>
                </div>
              </div>
              {mapSrc && (
                <div className="map-wrap">
                  <iframe
                    title={`Mapa de ${property.title}`}
                    src={mapSrc}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </section>

            <p className="detail-meta">
              Publicado {timeAgo(property.published_at || property.created_at)} ·{" "}
              {formatDate(property.created_at)}
            </p>
          </div>

          <aside className="contact-panel">
            <div className="contact-seller">
              <span className="avatar">{initials(property.owner.display_name)}</span>
              <div>
                <span className="contact-label">Publicado por</span>
                <strong>{property.contact_name || property.owner.display_name}</strong>
                <span className="contact-since">
                  En CubaPlace desde {property.owner.member_since}
                </span>
              </div>
              {property.owner.is_verified && (
                <span className="verified-pill" title="Vendedor verificado">
                  <ShieldCheck size={15} />
                </span>
              )}
            </div>

            {sent ? (
              <div className="contact-success">
                <span className="success-icon">
                  <Check size={22} />
                </span>
                <h3>Mensaje enviado</h3>
                <p>
                  El vendedor recibió tus datos y podrá contactarte. También puedes
                  escribirle directo por WhatsApp.
                </p>
                {wa && (
                  <a href={wa} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-block">
                    <MessageCircle size={18} /> Abrir WhatsApp
                  </a>
                )}
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleContact}>
                <h3>Contacta al vendedor</h3>
                <p className="contact-hint">
                  Sin cuenta. Déjanos tus datos y el vendedor te escribirá.
                </p>

                <label className="field">
                  <span>Tu nombre *</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Teléfono o WhatsApp</span>
                  <input
                    type="tel"
                    placeholder="+53 5XXX XXXX"
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Correo (opcional)</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                  />
                </label>

                <label className="field">
                  <span>Mensaje *</span>
                  <textarea
                    rows="3"
                    required
                    minLength={10}
                    placeholder="Hola, me interesa este inmueble..."
                    value={form.message}
                    onChange={(event) =>
                      setForm({ ...form, message: event.target.value })
                    }
                  />
                </label>

                <input
                  type="text"
                  className="hp-field"
                  tabIndex="-1"
                  autoComplete="off"
                  aria-hidden="true"
                  value={form.website}
                  onChange={(event) =>
                    setForm({ ...form, website: event.target.value })
                  }
                />

                {formError && <div className="alert alert-error">{formError}</div>}

                <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
                  {sending ? "Enviando..." : "Enviar mensaje"}
                </button>

                <p className="contact-direct-hint">
                  Contáctame directo aquí 👇
                </p>
              </form>
            )}

            <div className="contact-direct">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-block">
                  <MessageCircle size={18} /> WhatsApp
                </a>
              )}
              {tel && (
                <a href={tel} className="btn btn-secondary btn-block">
                  <Phone size={17} /> {property.contact_phone}
                </a>
              )}
            </div>

            <p className="contact-safety">
              <ShieldCheck size={14} /> Consejo: visita el inmueble y verifica la
              documentación antes de pagar.
            </p>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="section similar-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">También te puede interesar</span>
                <h2>Inmuebles en {property.city}</h2>
              </div>
              <Link to={`/propiedades?city=${encodeURIComponent(property.city)}`} className="link-arrow">
                Ver todos
              </Link>
            </div>
            <div className="property-grid">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {lightbox && gallery.length > 0 && (
        <div className="lightbox" role="dialog" aria-modal="true">
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightbox(false)}
            aria-label="Cerrar galería"
          >
            <X size={24} />
          </button>
          {gallery.length > 1 && (
            <button
              type="button"
              className="lightbox-nav prev"
              onClick={() =>
                setActiveImage((index) => (index - 1 + gallery.length) % gallery.length)
              }
              aria-label="Foto anterior"
            >
              <ChevronLeft size={28} />
            </button>
          )}
          <img src={gallery[activeImage]} alt={property.title} />
          {gallery.length > 1 && (
            <button
              type="button"
              className="lightbox-nav next"
              onClick={() => setActiveImage((index) => (index + 1) % gallery.length)}
              aria-label="Foto siguiente"
            >
              <ChevronRight size={28} />
            </button>
          )}
          <span className="lightbox-count">
            {activeImage + 1} / {gallery.length}
          </span>
        </div>
      )}
    </div>
  );
}
