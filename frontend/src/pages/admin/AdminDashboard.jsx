import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Eye,
  Inbox,
  ShieldAlert,
  Users,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { timeAgo, usePageTitle } from "../../lib/format";
import { DashHeader, StatCard } from "../../components/DashHeader";
import { PageLoading } from "../../components/Spinner";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { LEAD_STATUS } from "../../lib/constants";

const STATUS_META = {
  active: { label: "Activa", tone: "success" },
  trialing: { label: "Prueba", tone: "info" },
  suspended: { label: "Suspendida", tone: "danger" },
  expired: { label: "Vencida", tone: "danger" },
  past_due: { label: "Pendiente", tone: "warning" },
  canceled: { label: "Cancelada", tone: "neutral" },
};

export default function AdminDashboard() {
  usePageTitle("Administración");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/admin/overview/")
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
  }, []);

  if (loading) return <PageLoading label="Cargando administración..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const sellers = data?.sellers || {};
  const properties = data?.properties || {};
  const leads = data?.leads || {};

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Administración"
        title="Resumen del negocio"
        subtitle="Suscripciones, anuncios y contactos de toda la plataforma."
        actions={
          <Link to="/admin/vendedores" className="btn btn-primary">
            <Users size={17} /> Gestionar vendedores
          </Link>
        }
      />

      {sellers.needs_attention > 0 && (
        <div className="banner banner-warning">
          <span className="banner-icon">
            <ShieldAlert size={20} />
          </span>
          <div>
            <strong>
              {sellers.needs_attention} vendedor
              {sellers.needs_attention > 1 ? "es" : ""} requiere
              {sellers.needs_attention === 1 ? "" : "n"} atención
            </strong>
            <p>
              Tienen la suscripción vencida, suspendida o pendiente de renovación. Sus
              anuncios no se muestran al público.
            </p>
          </div>
          <Link to="/admin/vendedores?subscription_status=attention" className="btn btn-secondary btn-sm">
            Revisar <ArrowRight size={15} />
          </Link>
        </div>
      )}

      <div className="stat-grid">
        <StatCard
          icon={Users}
          label="Vendedores"
          value={sellers.total || 0}
          hint={`${sellers.active_subscriptions || 0} con plan activo`}
          tone="forest"
          to="/admin/vendedores"
        />
        <StatCard
          icon={Building2}
          label="Anuncios públicos"
          value={properties.public || 0}
          hint={`${properties.total || 0} en total`}
          tone="info"
          to="/admin/propiedades"
        />
        <StatCard
          icon={Inbox}
          label="Contactos"
          value={leads.total || 0}
          hint={`${leads.new || 0} sin atender`}
          tone="accent"
          to="/admin/leads"
        />
        <StatCard
          icon={CalendarClock}
          label="Vencen pronto"
          value={sellers.expiring_soon || 0}
          hint="Suscripciones en los próximos 7 días"
          tone="sand"
          to="/admin/vendedores?subscription_status=active"
        />
      </div>

      <div className="dash-columns">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Vendedores recientes</h2>
              <p>Últimas cuentas creadas en la plataforma.</p>
            </div>
            <Link to="/admin/vendedores" className="link-arrow">
              Ver todos <ArrowRight size={15} />
            </Link>
          </div>

          {data?.recent_sellers?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Vendedor</th>
                    <th>Plan</th>
                    <th>Estado</th>
                    <th>Anuncios</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_sellers.map((seller) => {
                    const meta =
                      STATUS_META[seller.subscription?.effective_status] ||
                      STATUS_META.canceled;
                    return (
                      <tr key={seller.id}>
                        <td>
                          <strong>{seller.display_name}</strong>
                          <span className="table-sub">{seller.email}</span>
                        </td>
                        <td>{seller.subscription?.plan?.name || "Sin plan"}</td>
                        <td>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td>
                          {seller.properties_public} / {seller.properties_published}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Users} title="Sin vendedores todavía" />
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Contactos recientes</h2>
              <p>Mensajes enviados desde los anuncios.</p>
            </div>
            <Link to="/admin/leads" className="link-arrow">
              Ver todos <ArrowRight size={15} />
            </Link>
          </div>

          {data?.recent_leads?.length ? (
            <div className="lead-mini-list">
              {data.recent_leads.map((lead) => {
                const meta =
                  LEAD_STATUS.find((item) => item.value === lead.status) ||
                  LEAD_STATUS[0];
                return (
                  <div key={lead.id} className="lead-mini">
                    <span className="avatar avatar-sm">
                      {lead.name
                        .split(" ")
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="lead-mini-body">
                      <strong>{lead.name}</strong>
                      <span>{lead.property_title}</span>
                    </div>
                    <div className="lead-mini-meta">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span>{timeAgo(lead.created_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon={Inbox} title="Sin contactos todavía" />
          )}
        </section>
      </div>

      <div className="dash-columns">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Salud del catálogo</h2>
              <p>Distribución de anuncios por visibilidad.</p>
            </div>
          </div>
          <div className="health-grid">
            <div>
              <span className="health-dot success" />
              <strong>{properties.public || 0}</strong>
              <span>Públicos</span>
            </div>
            <div>
              <span className="health-dot warning" />
              <strong>{properties.hidden_subscription || 0}</strong>
              <span>Ocultos por suscripción</span>
            </div>
            <div>
              <span className="health-dot danger" />
              <strong>{properties.hidden_moderation || 0}</strong>
              <span>Ocultos por moderación</span>
            </div>
            <div>
              <span className="health-dot neutral" />
              <strong>{properties.draft || 0}</strong>
              <span>Borradores</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Accesos rápidos</h2>
              <p>Las tareas más frecuentes del administrador.</p>
            </div>
          </div>
          <div className="quick-grid quick-grid-compact">
            <Link to="/admin/vendedores?subscription_status=attention" className="quick-action">
              <ShieldAlert size={19} />
              <div>
                <strong>Renovaciones pendientes</strong>
                <span>{sellers.needs_attention || 0} cuentas por revisar</span>
              </div>
            </Link>
            <Link to="/admin/propiedades" className="quick-action">
              <Eye size={19} />
              <div>
                <strong>Moderar anuncios</strong>
                <span>Ocultar o destacar publicaciones</span>
              </div>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
