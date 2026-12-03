import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Building2,
  Check,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { formatDateTime, phoneLink, usePageTitle, whatsappLink } from "../../lib/format";
import { DashHeader } from "../../components/DashHeader";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { PageLoading } from "../../components/Spinner";
import { Pagination } from "../../components/Pagination";
import { useToast } from "../../context/ToastContext";
import { LEAD_STATUS } from "../../lib/constants";

function LeadCard({ lead, onUpdated }) {
  const toast = useToast();
  const [status, setStatus] = useState(lead.status);
  const [notes, setNotes] = useState(lead.seller_notes || "");
  const [saving, setSaving] = useState(false);
  const statusMeta =
    LEAD_STATUS.find((item) => item.value === lead.status) || LEAD_STATUS[0];
  const wa = whatsappLink(
    lead.phone,
    `Hola ${lead.name}, te escribo por "${lead.property_title}" en CubaPlace.`,
  );

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/my/leads/${lead.id}/`, {
        status,
        seller_notes: notes,
      });
      toast.success("Contacto actualizado.");
      onUpdated?.();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="lead-card">
      <header className="lead-card-head">
        <div className="lead-person">
          <span className="avatar">
            {lead.name
              .split(" ")
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase()}
          </span>
          <div>
            <strong>{lead.name}</strong>
            <span>{formatDateTime(lead.created_at)}</span>
          </div>
        </div>
        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
      </header>

      <div className="lead-property">
        <Building2 size={16} />
        <Link to={`/propiedades/${lead.property_slug}`}>
          {lead.property_title}
        </Link>
      </div>

      <p className="lead-message">“{lead.message}”</p>

      <div className="lead-contact-row">
        {lead.phone && (
          <a href={phoneLink(lead.phone)} className="lead-contact">
            <Phone size={15} /> {lead.phone}
          </a>
        )}
        {lead.email && (
          <a href={`mailto:${lead.email}`} className="lead-contact">
            <Mail size={15} /> {lead.email}
          </a>
        )}
        {wa && (
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="lead-contact whatsapp"
          >
            <MessageCircle size={15} /> WhatsApp
          </a>
        )}
      </div>

      <div className="lead-manage">
        <label className="field">
          <span>Estado</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            {LEAD_STATUS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field lead-notes">
          <span>Notas internas</span>
          <textarea
            rows="2"
            placeholder="Ej. Llamé, pidió fotos del patio..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={save}
          disabled={saving}
        >
          <Check size={15} /> {saving ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </article>
  );
}

export default function SellerLeads() {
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
      const response = await api.get("/my/leads/", {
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
        eyebrow="Bandeja"
        title="Contactos recibidos"
        subtitle="Da seguimiento a cada interesado y no pierdas oportunidades."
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
            placeholder="Buscar por nombre, teléfono o inmueble..."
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
          title="No hay contactos por aquí"
          text="Cuando alguien escriba desde tus anuncios, aparecerá en esta bandeja."
        />
      ) : (
        <div className="lead-list">
          {data.results.map((lead) => (
            <LeadCard key={lead.id} lead={lead} onUpdated={load} />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        count={data.count}
        onChange={(nextPage) => updateParam("page", String(nextPage))}
      />
    </div>
  );
}
