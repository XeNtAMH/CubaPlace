import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { api, getErrorMessage } from "../lib/api";
import { PROPERTY_TYPES, LISTING_TYPES } from "../lib/constants";
import { PropertyCard } from "../components/PropertyCard";
import { Seo } from "../components/Seo";
import { CardSkeleton } from "../components/Spinner";
import { EmptyState } from "../components/EmptyState";
import { Pagination } from "../components/Pagination";

const EMPTY_FILTERS = {
  search: "",
  city: "",
  property_type: "",
  listing_type: "",
  bedrooms: "",
  min_price: "",
  max_price: "",
};

function readFilters(params) {
  return Object.fromEntries(
    Object.keys(EMPTY_FILTERS).map((key) => [key, params.get(key) || ""]),
  );
}

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsString = searchParams.toString();
  const [filters, setFilters] = useState(() => readFilters(searchParams));
  const [form, setForm] = useState(() => readFilters(searchParams));
  const [data, setData] = useState({ results: [], count: 0 });
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const listingType = filters.listing_type;
  const title =
    listingType === "rent"
      ? "Inmuebles en alquiler"
      : listingType === "sale"
        ? "Inmuebles en venta"
        : "Explorar inmuebles";
  const seoTitle = filters.city ? `${title} en ${filters.city}` : title;

  useEffect(() => {
    const next = readFilters(new URLSearchParams(paramsString));
    setFilters(next);
    setForm(next);
  }, [paramsString]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = Object.fromEntries(new URLSearchParams(paramsString));
    api
      .get("/properties/", { params })
      .then((response) => {
        if (active) setData(response.data);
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
  }, [paramsString]);

  useEffect(() => {
    api
      .get("/locations/")
      .then((response) => setLocations(response.data || []))
      .catch(() => setLocations([]));
  }, []);

  const cities = useMemo(() => {
    const unique = new Map();
    locations.forEach((location) => {
      if (!unique.has(location.city)) unique.set(location.city, location.count);
    });
    return Array.from(unique.entries());
  }, [locations]);

  const page = Number(searchParams.get("page") || 1);
  const ordering = searchParams.get("ordering") || "-created_at";

  const applyFilters = (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    Object.entries(form).forEach(([key, value]) => {
      if (value !== "" && value !== null && value !== undefined) {
        next.set(key, value);
      }
    });
    next.set("page", "1");
    setSearchParams(next);
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    setForm(EMPTY_FILTERS);
    setSearchParams({});
    setFiltersOpen(false);
  };

  const changeOrdering = (value) => {
    const next = new URLSearchParams(searchParams);
    next.set("ordering", value);
    next.set("page", "1");
    setSearchParams(next);
  };

  const changePage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 220, behavior: "smooth" });
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="listings-page">
      <Seo
        title={seoTitle}
        description={`${seoTitle} en Cuba. Fotos, precios, ubicación y contacto directo con el vendedor. Sin registro para compradores.`}
        path="/propiedades"
      />
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Catálogo CubaPlace</span>
          <h1>{title}</h1>
          <p>
            Explora sin registrarte. Cuando algo te interese, contacta directo al
            vendedor.
          </p>
        </div>
      </section>

      <div className="container listings-layout">
        <aside className={`filters-panel ${filtersOpen ? "is-open" : ""}`}>
          <div className="filters-head">
            <h2>
              <SlidersHorizontal size={18} /> Filtros
            </h2>
            <button
              type="button"
              className="icon-btn filters-close"
              onClick={() => setFiltersOpen(false)}
              aria-label="Cerrar filtros"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={applyFilters} className="filters-form">
            <label className="field">
              <span>Buscar</span>
              <div className="input-with-icon">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Título, zona, dirección..."
                  value={form.search}
                  onChange={(event) =>
                    setForm({ ...form, search: event.target.value })
                  }
                />
              </div>
            </label>

            <label className="field">
              <span>Ciudad</span>
              <div className="input-with-icon">
                <MapPin size={16} />
                <select
                  value={form.city}
                  onChange={(event) =>
                    setForm({ ...form, city: event.target.value })
                  }
                >
                  <option value="">Todas las ciudades</option>
                  {cities.map(([city, count]) => (
                    <option key={city} value={city}>
                      {city} ({count})
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="field">
              <span>Tipo de inmueble</span>
              <select
                value={form.property_type}
                onChange={(event) =>
                  setForm({ ...form, property_type: event.target.value })
                }
              >
                <option value="">Todos los tipos</option>
                {PROPERTY_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Operación</span>
              <select
                value={form.listing_type}
                onChange={(event) =>
                  setForm({ ...form, listing_type: event.target.value })
                }
              >
                <option value="">Venta y alquiler</option>
                {LISTING_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Habitaciones (mínimo)</span>
              <select
                value={form.bedrooms}
                onChange={(event) =>
                  setForm({ ...form, bedrooms: event.target.value })
                }
              >
                <option value="">Cualquiera</option>
                {[1, 2, 3, 4, 5].map((number) => (
                  <option key={number} value={number}>
                    {number}+
                  </option>
                ))}
              </select>
            </label>

            <div className="field-row">
              <label className="field">
                <span>Precio mínimo</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.min_price}
                  onChange={(event) =>
                    setForm({ ...form, min_price: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Precio máximo</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Sin límite"
                  value={form.max_price}
                  onChange={(event) =>
                    setForm({ ...form, max_price: event.target.value })
                  }
                />
              </label>
            </div>

            <div className="filters-actions">
              <button type="submit" className="btn btn-primary btn-block">
                Aplicar filtros
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={resetFilters}
              >
                Limpiar
              </button>
            </div>
          </form>
        </aside>

        <section className="listings-results">
          <div className="results-bar">
            <div className="results-count">
              <strong>{loading ? "…" : data.count}</strong>
              <span>{data.count === 1 ? "inmueble" : "inmuebles"}</span>
              {activeFilterCount > 0 && (
                <span className="results-filter-note">
                  · {activeFilterCount} filtro{activeFilterCount > 1 ? "s" : ""}
                </span>
              )}
            </div>

            <div className="results-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm filters-toggle"
                onClick={() => setFiltersOpen(true)}
              >
                <Filter size={16} /> Filtros
              </button>
              <label className="sort-control">
                <span>Ordenar</span>
                <select
                  value={ordering}
                  onChange={(event) => changeOrdering(event.target.value)}
                >
                  <option value="-created_at">Más recientes</option>
                  <option value="price">Menor precio</option>
                  <option value="-price">Mayor precio</option>
                  <option value="-area_m2">Mayor superficie</option>
                </select>
              </label>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="property-grid property-grid-listings">
            {loading
              ? Array.from({ length: 6 }).map((_, index) => (
                  <CardSkeleton key={index} />
                ))
              : data.results.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
          </div>

          {!loading && !error && data.results.length === 0 && (
            <EmptyState
              title="No encontramos inmuebles con esos filtros"
              text="Prueba ampliar el presupuesto, cambiar la ciudad o limpiar los filtros."
              actionLabel="Limpiar filtros"
              onAction={resetFilters}
            />
          )}

          <Pagination
            page={page}
            count={data.count}
            onChange={changePage}
          />
        </section>
      </div>
    </div>
  );
}
