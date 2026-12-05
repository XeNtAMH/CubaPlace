import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Eye,
  Inbox,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { formatCompact, formatDate, timeAgo, usePageTitle } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { DashHeader, StatCard } from "../../components/DashHeader";
import { PageLoading } from "../../components/Spinner";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { LEAD_STATUS, VISIBILITY } from "../../lib/constants";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 18) return "Buenas tardes";
  return "Buenas noches";
}

export default function SellerDashboard() {
  usePageTitle("Panel de vendedor");
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/my/dashboard/")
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

  const closeDelete = () => {
    if (deleting) return;
    setDeleteOpen(false);
    setDeleteError("");
    setDeletePassword("");
    setDeleteConfirm("");
  };

  const handleDeleteAccount = async (event) => {
    event.preventDefault();
    setDeleteError("");
    setDeleting(true);
    try {
      await api.post("/auth/delete-account/", {
        password: deletePassword,
        confirm: deleteConfirm,
      });
      toast.success("Tu cuenta y tus datos fueron eliminados.");
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading) return <PageLoading label="Cargando tu panel..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const subscription = data?.subscription;
  const hasAccess = subscription?.has_access;
  const isAdmin = user?.is_staff;
  const isPermanent = isAdmin || subscription?.is_permanent;
  const leads = data?.leads || { total: 0, new: 0 };
  const properties = data?.properties || { total: 0, visible: 0, published: 0 };

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Panel de vendedor"
        title={`${greeting()}, ${user?.display_name?.split(" ")[0] || ""}`}
        subtitle="Este es el estado de tu cartera inmobiliaria."
        actions={
          <Link to="/vender/propiedades/nueva" className="btn btn-primary">
            <Plus size={17} /> Publicar inmueble
          </Link>
        }
      />

      {hasAccess && subscription?.effective_status === "trialing" && (
        <div className="banner banner-info">
          <span className="banner-icon">
            <Sparkles size={20} />
          </span>
          <div>
            <strong>Estás en periodo de prueba</strong>
            <p>
              Te quedan {subscription.days_left} días. Activa un plan para que tus
              anuncios sigan visibles.
            </p>
          </div>
          <Link to="/vender/suscripcion" className="btn btn-secondary btn-sm">
            Ver planes
          </Link>
        </div>
      )}

      {hasAccess &&
        subscription?.effective_status === "active" &&
        subscription.days_left <= 5 && (
          <div className="banner banner-warning">
            <span className="banner-icon">
              <CalendarClock size={20} />
            </span>
            <div>
              <strong>Tu plan vence en {subscription.days_left} días</strong>
              <p>Renueva para evitar que tus anuncios se oculten.</p>
            </div>
            <Link to="/vender/suscripcion" className="btn btn-secondary btn-sm">
              Renovar
            </Link>
          </div>
        )}

      <div className="stat-grid">
        <StatCard
          icon={Building2}
          label="Anuncios publicados"
          value={`${properties.published} / ${properties.total}`}
          hint={`${properties.visible} visibles al público`}
          tone="forest"
          to="/vender/propiedades"
        />
        <StatCard
          icon={Eye}
          label="Visitas acumuladas"
          value={formatCompact(data?.views || 0)}
          hint="En todos tus anuncios"
          tone="info"
        />
        <StatCard
          icon={Inbox}
          label="Contactos"
          value={formatCompact(leads.total)}
          hint={`${leads.new} sin atender`}
          tone="accent"
          to="/vender/leads"
        />
        <StatCard
          icon={CalendarClock}
          label="Plan actual"
          value={subscription?.plan_name || "Sin plan"}
          hint={
            isPermanent
              ? "Acceso permanente"
              : subscription
                ? `${subscription.days_left} días restantes`
                : "Activa un plan para publicar"
          }
          tone="sand"
          to="/vender/suscripcion"
        />
      </div>

      <div className="dash-columns">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Contactos recientes</h2>
              <p>Interesados que escribieron desde tus anuncios.</p>
            </div>
            <Link to="/vender/leads" className="link-arrow">
              Ver todos <ArrowRight size={15} />
            </Link>
          </div>

          {data?.recent_leads?.length ? (
            <div className="lead-mini-list">
              {data.recent_leads.map((lead) => {
                const status =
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
                      <Badge tone={status.tone}>{status.label}</Badge>
                      <span>{timeAgo(lead.created_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Inbox}
              title="Todavía no tienes contactos"
              text="Cuando alguien escriba desde un anuncio, aparecerá aquí."
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Tus anuncios</h2>
              <p>Los últimos inmuebles que creaste.</p>
            </div>
            <Link to="/vender/propiedades" className="link-arrow">
              Gestionar <ArrowRight size={15} />
            </Link>
          </div>

          {data?.recent_properties?.length ? (
            <div className="property-mini-list">
              {data.recent_properties.map((property) => {
                const visibility =
                  VISIBILITY[property.visibility] || VISIBILITY.draft;
                return (
                  <Link
                    key={property.id}
                    to={`/vender/propiedades/${property.id}/editar`}
                    className="property-mini"
                  >
                    <div className="property-mini-media">
                      {property.cover_url ? (
                        <img src={property.cover_url} alt={property.title} />
                      ) : (
                        <Building2 size={20} />
                      )}
                    </div>
                    <div className="property-mini-body">
                      <strong>{property.title}</strong>
                      <span>
                        {formatCompact(property.views_count)} visitas ·{" "}
                        {property.leads_count} contactos
                      </span>
                    </div>
                    <Badge tone={visibility.tone}>{visibility.label}</Badge>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Building2}
              title="Aún no has publicado nada"
              text="Crea tu primer anuncio y empieza a recibir interesados."
              actionLabel="Publicar inmueble"
              actionTo="/vender/propiedades/nueva"
            />
          )}
        </section>
      </div>

      <section className="panel quick-panel">
        <div className="panel-head">
          <div>
            <h2>Atajos</h2>
            <p>Lo que más vas a usar en el día a día.</p>
          </div>
        </div>
        <div className="quick-grid">
          <Link to="/vender/propiedades/nueva" className="quick-action">
            <Plus size={20} />
            <div>
              <strong>Publicar inmueble</strong>
              <span>Portada, fotos, precio y contacto</span>
            </div>
          </Link>
          <Link to="/vender/propiedades" className="quick-action">
            <Building2 size={20} />
            <div>
              <strong>Editar mis anuncios</strong>
              <span>Cambia precios, fotos o visibilidad</span>
            </div>
          </Link>
          <Link to="/vender/leads" className="quick-action">
            <Inbox size={20} />
            <div>
              <strong>Revisar contactos</strong>
              <span>{leads.new} mensajes sin atender</span>
            </div>
          </Link>
          <Link to="/vender/suscripcion" className="quick-action">
            <CalendarClock size={20} />
            <div>
              <strong>Mi suscripción</strong>
              <span>
                {isPermanent
                  ? "Acceso permanente de administrador"
                  : subscription
                    ? `Vence el ${formatDate(subscription.current_period_end)}`
                    : "Activa un plan"}
              </span>
            </div>
          </Link>
        </div>
      </section>

      {!isAdmin && (
        <section className="panel danger-panel">
          <div className="panel-head">
            <div>
              <h2>Mi cuenta</h2>
              <p>Gestiona la eliminación de tu cuenta y de tus datos.</p>
            </div>
          </div>
          <div className="danger-zone">
            <div>
              <strong>Eliminar mi cuenta</strong>
              <span>
                Se borrarán tu cuenta, tus anuncios, tus fotos y los contactos
                recibidos. Esta acción no se puede deshacer.
              </span>
            </div>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 size={16} /> Eliminar mi cuenta
            </button>
          </div>
        </section>
      )}

      <Modal
        open={deleteOpen}
        onClose={closeDelete}
        title="Eliminar mi cuenta"
        description="Esta acción es permanente. Escribe ELIMINAR y tu contraseña para confirmar."
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeDelete}
              disabled={deleting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="delete-account-form"
              className="btn btn-danger"
              disabled={deleting}
            >
              {deleting ? "Eliminando..." : "Eliminar definitivamente"}
            </button>
          </>
        }
      >
        <form
          id="delete-account-form"
          className="modal-form"
          onSubmit={handleDeleteAccount}
        >
          {deleteError && <div className="alert alert-error">{deleteError}</div>}
          <label className="field">
            <span>Escribe ELIMINAR</span>
            <input
              type="text"
              value={deleteConfirm}
              onChange={(event) => setDeleteConfirm(event.target.value)}
              placeholder="ELIMINAR"
              autoComplete="off"
              required
            />
          </label>
          <label className="field">
            <span>Contraseña actual</span>
            <input
              type="password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
        </form>
      </Modal>
    </div>
  );
}
