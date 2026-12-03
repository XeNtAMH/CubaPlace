import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Building2,
  Eye,
  EyeOff,
  Inbox,
  Search,
  Star,
  ExternalLink,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { formatCompact, formatMoney, usePageTitle } from "../../lib/format";
import { DashHeader } from "../../components/DashHeader";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { PageLoading } from "../../components/Spinner";
import { Pagination } from "../../components/Pagination";
import { useToast } from "../../context/ToastContext";
import { VISIBILITY } from "../../lib/constants";

export default function AdminProperties() {
  usePageTitle("Moderar anuncios");
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [busyId, setBusyId] = useState(null);
  const paramsString = searchParams.toString();
  const page = Number(searchParams.get("page") || 1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/admin/properties/", {
        params: Object.fromEntries(new URLSearchParams(paramsString)),
      });
      setData(response.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [paramsString, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const hide = async (property) => {
    const reason = window.prompt(
      `Motivo para ocultar "${property.title}":`,
      "Revisión de moderación",
    );
    if (reason === null) return;
    setBusyId(property.id);
    try {
      await api.post(`/admin/properties/${property.id}/hide/`, { reason });
      toast.success("Anuncio oculto al público.");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const show = async (property) => {
    setBusyId(property.id);
    try {
      await api.post(`/admin/properties/${property.id}/show/`);
      toast.success("Anuncio visible de nuevo.");
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeatured = async (property) => {
    setBusyId(property.id);
    try {
      await api.post(`/admin/properties/${property.id}/feature/`, {
        featured: !property.is_featured,
      });
      toast.success(
        property.is_featured ? "Anuncio ya no está destacado." : "Anuncio destacado.",
      );
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Administración"
        title="Anuncios"
        subtitle="Modera el catálogo: oculta publicaciones y destaca las mejores."
      />

      <div className="toolbar">
        <form
          className="toolbar-search"
          onSubmit={(event) => {
            event.preventDefault();
            updateParam("search", search.trim());
          }}
        >
          <Search size={17} />
          <input
            type="text"
            placeholder="Buscar por título, ciudad o vendedor..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="btn btn-secondary btn-sm">
            Buscar
          </button>
        </form>
        <label className="toolbar-select">
          <span>Estado</span>
          <select
            value={searchParams.get("status") || ""}
            onChange={(event) => updateParam("status", event.target.value)}
          >
            <option value="">Todos</option>
            <option value="published">Publicados</option>
            <option value="draft">Borradores</option>
            <option value="sold">Vendidos</option>
            <option value="archived">Archivados</option>
          </select>
        </label>
        <label className="toolbar-select">
          <span>Moderación</span>
          <select
            value={searchParams.get("admin_hidden") || ""}
            onChange={(event) => updateParam("admin_hidden", event.target.value)}
          >
            <option value="">Todos</option>
            <option value="true">Ocultos por moderación</option>
            <option value="false">No ocultos</option>
          </select>
        </label>
      </div>

      {loading ? (
        <PageLoading label="Cargando anuncios..." />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No hay anuncios con esos filtros"
          text="Cambia la búsqueda o limpia los filtros para ver más resultados."
        />
      ) : (
        <>
          <div className="table-wrap panel-table">
            <table className="data-table data-table-properties">
              <thead>
                <tr>
                  <th>Anuncio</th>
                  <th>Precio</th>
                  <th>Visibilidad</th>
                  <th>Métricas</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((property) => {
                  const visibility =
                    VISIBILITY[property.visibility] || VISIBILITY.draft;
                  const isBusy = busyId === property.id;
                  return (
                    <tr key={property.id}>
                      <td>
                        <div className="table-property">
                          <Link
                            to={`/propiedades/${property.slug}`}
                            className="list-thumb"
                            target="_blank"
                            rel="noreferrer"
                          >
                            {property.cover_url ? (
                              <img src={property.cover_url} alt={property.title} />
                            ) : (
                              <Building2 size={18} />
                            )}
                          </Link>
                          <div>
                            <strong>{property.title}</strong>
                            <span className="table-sub">
                              {property.city} · {property.owner_name}
                            </span>
                            <span className="table-sub">
                              {property.owner_email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>
                          {formatMoney(property.price, property.currency)}
                        </strong>
                        <span className="table-sub">
                          {property.listing_type_display}
                        </span>
                      </td>
                      <td>
                        <Badge tone={visibility.tone}>
                          {visibility.label}
                        </Badge>
                        {property.admin_hidden && property.admin_hidden_reason && (
                          <span className="table-sub">
                            {property.admin_hidden_reason}
                          </span>
                        )}
                        {property.is_featured && (
                          <Badge tone="warning">Destacado</Badge>
                        )}
                      </td>
                      <td>
                        <div className="table-metrics">
                          <span>
                            <Eye size={14} />{" "}
                            {formatCompact(property.views_count)}
                          </span>
                          <span>
                            <Inbox size={14} /> {property.leads_count}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="table-actions">
                          {property.admin_hidden ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-xs"
                              onClick={() => show(property)}
                              disabled={isBusy}
                            >
                              <Eye size={14} /> Mostrar
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              onClick={() => hide(property)}
                              disabled={isBusy}
                            >
                              <EyeOff size={14} /> Ocultar
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            title={
                              property.is_featured
                                ? "Quitar destacado"
                                : "Destacar anuncio"
                            }
                            onClick={() => toggleFeatured(property)}
                            disabled={isBusy}
                          >
                            <Star size={16} />
                          </button>
                          <a
                            href={`/propiedades/${property.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="icon-btn"
                            title="Ver anuncio público"
                          >
                            <ExternalLink size={16} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            count={data.count}
            onChange={(nextPage) => updateParam("page", String(nextPage))}
          />
        </>
      )}
    </div>
  );
}
