import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Building2,
  Eye,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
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

export default function MyProperties() {
  usePageTitle("Mis anuncios");
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState(searchParams.get("search") || "");

  const paramsString = searchParams.toString();
  const page = Number(searchParams.get("page") || 1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/my/properties/", {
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

  const handleSearch = (event) => {
    event.preventDefault();
    updateParam("search", search.trim());
  };

  const runAction = async (property, action) => {
    if (action === "delete") {
      const confirmed = window.confirm(
        `¿Eliminar "${property.title}"? Esta acción no se puede deshacer.`,
      );
      if (!confirmed) return;
    }
    setBusyId(property.id);
    try {
      if (action === "delete") {
        await api.delete(`/my/properties/${property.id}/`);
        toast.success("Anuncio eliminado.");
      } else {
        await api.post(`/my/properties/${property.id}/${action}/`);
        toast.success(
          action === "publish"
            ? "Anuncio publicado."
            : action === "unpublish"
              ? "Anuncio pausado."
              : "Anuncio marcado como vendido.",
        );
      }
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const changePage = (nextPage) => updateParam("page", String(nextPage));

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Catálogo"
        title="Mis anuncios"
        subtitle="Crea, edita y controla la visibilidad de cada inmueble."
        actions={
          <Link to="/vender/propiedades/nueva" className="btn btn-primary">
            <Plus size={17} /> Nuevo anuncio
          </Link>
        }
      />

      <div className="toolbar">
        <form className="toolbar-search" onSubmit={handleSearch}>
          <Search size={17} />
          <input
            type="text"
            placeholder="Buscar por título o ciudad..."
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
            <option value="draft">Borradores</option>
            <option value="published">Publicados</option>
            <option value="sold">Vendidos</option>
            <option value="archived">Archivados</option>
          </select>
        </label>
      </div>

      {loading ? (
        <PageLoading label="Cargando anuncios..." />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No tienes anuncios que coincidan"
          text="Publica tu primer inmueble o cambia los filtros de búsqueda."
          actionLabel="Publicar inmueble"
          actionTo="/vender/propiedades/nueva"
        />
      ) : (
        <div className="list-table">
          <div className="list-table-head">
            <span>Inmueble</span>
            <span>Precio</span>
            <span>Estado</span>
            <span>Métricas</span>
            <span>Acciones</span>
          </div>

          {data.results.map((property) => {
            const visibility = VISIBILITY[property.visibility] || VISIBILITY.draft;
            const isBusy = busyId === property.id;
            return (
              <div key={property.id} className="list-row">
                <div className="list-property">
                  <Link
                    to={`/vender/propiedades/${property.id}/editar`}
                    className="list-thumb"
                  >
                    {property.cover_url ? (
                      <img src={property.cover_url} alt={property.title} />
                    ) : (
                      <Building2 size={20} />
                    )}
                  </Link>
                  <div className="list-property-info">
                    <Link to={`/vender/propiedades/${property.id}/editar`}>
                      {property.title}
                    </Link>
                    <span>
                      {property.property_type_display} · {property.city}
                      {property.neighborhood ? `, ${property.neighborhood}` : ""}
                    </span>
                  </div>
                </div>

                <div className="list-price">
                  <strong>{formatMoney(property.price, property.currency)}</strong>
                  <span>{property.listing_type_display}</span>
                </div>

                <div className="list-status">
                  <Badge tone={visibility.tone}>{visibility.label}</Badge>
                  <span className="list-status-sub">
                    {property.status === "published"
                      ? "Publicado"
                      : property.status === "draft"
                        ? "Borrador"
                        : property.status === "sold"
                          ? "Vendido"
                          : "Archivado"}
                  </span>
                </div>

                <div className="list-metrics">
                  <span>
                    <Eye size={15} /> {formatCompact(property.views_count)}
                  </span>
                  <span>
                    <Inbox size={15} /> {property.leads_count}
                  </span>
                </div>

                <div className="list-actions">
                  <Link
                    to={`/vender/propiedades/${property.id}/editar`}
                    className="icon-btn"
                    title="Editar"
                  >
                    <Pencil size={16} />
                  </Link>
                  {property.status === "published" ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={isBusy}
                      onClick={() => runAction(property, "unpublish")}
                    >
                      Pausar
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      disabled={isBusy}
                      onClick={() => runAction(property, "publish")}
                    >
                      Publicar
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Eliminar"
                    disabled={isBusy}
                    onClick={() => runAction(property, "delete")}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          <Pagination page={page} count={data.count} onChange={changePage} />
        </div>
      )}
    </div>
  );
}
