import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Inbox, Mail, MessageCircle, Phone, Search } from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import {
  formatDateTime,
  phoneLink,
  usePageTitle,
  whatsappLink,
} from "../../lib/format";
import { DashHeader } from "../../components/DashHeader";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { PageLoading } from "../../components/Spinner";
import { Pagination } from "../../components/Pagination";
import { useToast } from "../../context/ToastContext";
import { LEAD_STATUS } from "../../lib/constants";

export default function AdminLeads() {
  usePageTitle("Contactos");
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ results: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const paramsString = searchParams.toString();
  const page = Number(searchParams.get("page") || 1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/admin/leads/", {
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

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Administración"
        title="Contactos"
        subtitle="Todos los mensajes que los interesados envían a los vendedores."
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
            placeholder="Buscar por nombre, correo o inmueble..."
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
            {LEAD_STATUS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <PageLoading label="Cargando contactos..." />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No hay contactos con esos filtros"
          text="Cuando los compradores escriban, los verás aquí."
        />
      ) : (
        <>
          <div className="table-wrap panel-table">
            <table className="data-table data-table-leads">
              <thead>
                <tr>
                  <th>Contacto</th>
                  <th>Inmueble</th>
                  <th>Vendedor</th>
                  <th>Mensaje</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((lead) => {
                  const meta =
                    LEAD_STATUS.find((item) => item.value === lead.status) ||
                    LEAD_STATUS[0];
                  const wa = whatsappLink(lead.phone, `Hola ${lead.name}, te escribo desde CubaPlace.`);
                  return (
                    <tr key={lead.id}>
                      <td>
                        <div className="number-cell">
                          <strong>{lead.name}</strong>
                          <span className="table-sub">
                            {lead.phone || lead.email || "Sin datos"}
                          </span>
                          <div className="inline-contact">
                            {lead.phone && (
                              <a href={phoneLink(lead.phone)} title="Llamar">
                                <Phone size={13} />
                              </a>
                            )}
                            {lead.email && (
                              <a href={`mailto:${lead.email}`} title="Correo">
                                <Mail size={13} />
                              </a>
                            )}
                            {wa && (
                              <a href={wa} target="_blank" rel="noreferrer" title="WhatsApp">
                                <MessageCircle size={13} />
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <Link
                          to={`/propiedades/${lead.property_slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="table-link"
                        >
                          {lead.property_title}
                        </Link>
                      </td>
                      <td>
                        <strong>{lead.seller_name}</strong>
                        <span className="table-sub">{lead.seller_email}</span>
                      </td>
                      <td>
                        <p className="table-message">{lead.message}</p>
                      </td>
                      <td>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td>{formatDateTime(lead.created_at)}</td>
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
