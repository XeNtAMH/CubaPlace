import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Download,
  Handshake,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { api } from "../lib/api";
import { formatCompact, formatMoney } from "../lib/format";
import { PropertyCard } from "../components/PropertyCard";
import { PropertyMedia } from "../components/PropertyMedia";
import { SearchBar } from "../components/SearchBar";
import { Seo } from "../components/Seo";
import { CardSkeleton } from "../components/Spinner";
import { EmptyState } from "../components/EmptyState";

const CITIES = [
  "La Habana",
  "Varadero",
  "Trinidad",
  "Santiago de Cuba",
  "Viñales",
  "Holguín",
];

const ANDROID_RELEASE =
  "https://github.com/XeNtAMH/CubaPlace/releases/latest";

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [featuredResponse, latestResponse, statsResponse] =
          await Promise.all([
            api.get("/properties/featured/"),
            api.get("/properties/", {
              params: { page_size: 6, ordering: "-created_at" },
            }),
            api.get("/stats/"),
          ]);
        if (!active) return;
        setFeatured(
          Array.isArray(featuredResponse.data) ? featuredResponse.data : [],
        );
        setLatest(
          Array.isArray(latestResponse.data?.results)
            ? latestResponse.data.results
            : [],
        );
        setStats(
          statsResponse.data && typeof statsResponse.data === "object"
            ? statsResponse.data
            : null,
        );
      } catch {
        // La portada es resiliente: si falla una sección, el resto se muestra.
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const heroProperty = featured[0] || latest[0];

  return (
    <>
      <Seo
        title="CubaPlace · Inmuebles en Cuba"
        description="Compra, vende o alquila casas, apartamentos y terrenos en Cuba. Explora el catálogo sin registrarte y contacta directo al vendedor."
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: "CubaPlace",
              url: window.location.origin,
              inLanguage: "es-CU",
              potentialAction: {
                "@type": "SearchAction",
                target: `${window.location.origin}/propiedades?search={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            },
            {
              "@type": "RealEstateAgent",
              name: "CubaPlace",
              url: window.location.origin,
              areaServed: "Cuba",
              description:
                "Marketplace inmobiliario para comprar, vender y alquilar inmuebles en Cuba.",
            },
          ],
        }}
      />
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Sparkles size={15} /> Inmuebles en Cuba · Compra y alquiler
            </span>
            <h1>
              Encuentra el lugar donde empieza tu <em>próxima historia</em>.
            </h1>
            <p className="hero-lead">
              Casas, apartamentos y terrenos publicados por vendedores reales.
              Explora sin registrarte y contacta directo por WhatsApp.
            </p>

            <SearchBar />

            <div className="hero-trust">
              <span>
                <CheckCircle2 size={16} /> Sin registro para compradores
              </span>
              <span>
                <ShieldCheck size={16} /> Vendedores verificados
              </span>
              <span>
                <MessageSquare size={16} /> Contacto directo
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-arch">
              {heroProperty ? (
                <PropertyMedia
                  src={heroProperty.cover_url}
                  alt={heroProperty.title}
                  iconSize={64}
                />
              ) : (
                <div className="hero-arch-placeholder">
                  <Building2 size={64} />
                </div>
              )}
            </div>

            {heroProperty && (
              <Link to={`/propiedades/${heroProperty.slug}`} className="hero-float-card">
                <span className="hero-float-tag">Destacado</span>
                <strong>{formatMoney(heroProperty.price, heroProperty.currency)}</strong>
                <span className="hero-float-title">{heroProperty.title}</span>
                <span className="hero-float-loc">
                  <MapPin size={14} /> {heroProperty.city}
                </span>
              </Link>
            )}

            <div className="hero-stat-card">
              <TrendingUp size={18} />
              <div>
                <strong>{stats ? formatCompact(stats.properties) : "—"}</strong>
                <span>inmuebles activos</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="container stats-grid">
          <div>
            <strong>{stats ? formatCompact(stats.properties) : "—"}</strong>
            <span>Inmuebles publicados</span>
          </div>
          <div>
            <strong>{stats ? formatCompact(stats.cities) : "—"}</strong>
            <span>Ciudades y municipios</span>
          </div>
          <div>
            <strong>{stats ? formatCompact(stats.verified_sellers) : "—"}</strong>
            <span>Vendedores verificados</span>
          </div>
          <div>
            <strong>0</strong>
            <span>Comisiones para compradores</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Selección CubaPlace</span>
              <h2>Propiedades que destacan</h2>
            </div>
            <Link to="/propiedades" className="link-arrow">
              Ver todas <ArrowRight size={16} />
            </Link>
          </div>

          <div className="property-grid">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <CardSkeleton key={index} />
                ))
              : featured.slice(0, 3).map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
          </div>

          {!loading && featured.length === 0 && (
            <EmptyState
              title="Todavía no hay anuncios destacados"
              text="Explora el catálogo completo mientras los vendedores publican."
              actionLabel="Ver inmuebles"
              actionTo="/propiedades"
            />
          )}
        </div>
      </section>

      <section className="section section-sand">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Recién llegados</span>
              <h2>Nuevas oportunidades</h2>
            </div>
            <Link to="/propiedades?ordering=-created_at" className="link-arrow">
              Explorar catálogo <ArrowRight size={16} />
            </Link>
          </div>

          <div className="property-grid">
            {loading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <CardSkeleton key={index} />
                ))
              : latest.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
          </div>

          {!loading && latest.length === 0 && (
            <EmptyState
              title="Aún no hay inmuebles publicados"
              text="Sé el primero en publicar una propiedad en CubaPlace."
              actionLabel="Publicar inmueble"
              actionTo="/registro"
            />
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Por ubicación</span>
              <h2>Explora por ciudad</h2>
            </div>
          </div>
          <div className="city-chips">
            {CITIES.map((city) => (
              <Link
                key={city}
                to={`/propiedades?city=${encodeURIComponent(city)}`}
                className="city-chip"
              >
                <MapPin size={16} /> {city}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="app-band" id="app">
        <div className="container app-band-grid">
          <div className="app-band-copy">
            <span className="eyebrow">
              <Smartphone size={14} /> App para Android
            </span>
            <h2>Lleva CubaPlace en tu teléfono.</h2>
            <p>
              Descarga la app gratis y explora inmuebles desde cualquier lugar.
              Sin anuncios y sin registro para compradores.
            </p>
            <div className="app-band-actions">
              <a
                className="btn btn-accent"
                href={ANDROID_RELEASE}
                target="_blank"
                rel="noreferrer"
              >
                <Download size={17} /> Descargar para Android
              </a>
              <Link to="/descargar" className="app-band-link">
                Ver instrucciones <ArrowRight size={15} />
              </Link>
            </div>
            <span className="app-band-note">
              Versión 1.0.0 · Android 7+ · 4,04 MB
            </span>
          </div>

          <div className="app-band-visual" aria-hidden="true">
            <div className="app-phone">
              <div className="app-phone-screen">
                <img
                  src="/icon-192.png"
                  alt=""
                  width="84"
                  height="84"
                  loading="lazy"
                />
                <strong>CubaPlace</strong>
                <span>Inmuebles en Cuba</span>
                <div className="app-phone-rows">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="seller-band">
        <div className="container seller-band-grid">
          <div>
            <span className="eyebrow eyebrow-light">Para vendedores</span>
            <h2>Tu inmueble, frente a los compradores correctos.</h2>
            <p>
              Crea tu cuenta, publica fotos y recibe contactos directos. Tú
              controlas tus anuncios; nosotros te damos las herramientas.
            </p>
            <div className="seller-band-actions">
              <Link to="/registro" className="btn btn-accent">
                Crear cuenta de vendedor <ArrowRight size={17} />
              </Link>
              <span className="seller-note">Activa tu cuenta con el administrador</span>
            </div>
          </div>
          <div className="seller-steps">
            <div className="seller-step">
              <span className="step-number">01</span>
              <div>
                <h3>Publica en minutos</h3>
                <p>Portada, galería, precio, ubicación y contacto en un solo formulario.</p>
              </div>
            </div>
            <div className="seller-step">
              <span className="step-number">02</span>
              <div>
                <h3>Gestiona tus contactos</h3>
                <p>Recibe interesados y dales seguimiento desde tu panel.</p>
              </div>
            </div>
            <div className="seller-step">
              <span className="step-number">03</span>
              <div>
                <h3>Mantén tu plan activo</h3>
                <p>Tus anuncios se muestran mientras tu suscripción esté al día.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="feature-row">
            <div className="feature-card">
              <BadgeCheck size={26} />
              <h3>Anuncios con información real</h3>
              <p>
                Fotos, metros cuadrados, ubicación y datos de contacto en cada
                publicación. Menos preguntas, mejores visitas.
              </p>
            </div>
            <div className="feature-card">
              <Handshake size={26} />
              <h3>Contacto directo, sin intermediarios</h3>
              <p>
                Los interesados escriben al vendedor por WhatsApp o formulario.
                Sin cuentas de comprador ni comisiones ocultas.
              </p>
            </div>
            <div className="feature-card">
              <ShieldCheck size={26} />
              <h3>Moderación y transparencia</h3>
              <p>
                El equipo de CubaPlace revisa las publicaciones y mantiene el
                catálogo libre de anuncios vencidos o duplicados.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
