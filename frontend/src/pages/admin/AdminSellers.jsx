import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  CreditCard,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  StickyNote,
  Users,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { formatDate, formatMoney, usePageTitle } from "../../lib/format";
import { DashHeader } from "../../components/DashHeader";
import { Badge } from "../../components/Badge";
import { EmptyState } from "../../components/EmptyState";
import { PageLoading } from "../../components/Spinner";
import { Pagination } from "../../components/Pagination";
import { Modal } from "../../components/Modal";
import { useToast } from "../../context/ToastContext";

const STATUS_META = {
  active: { label: "Activa", tone: "success" },
  trialing: { label: "Prueba", tone: "info" },
  suspended: { label: "Suspendida", tone: "danger" },
  expired: { label: "Vencida", tone: "danger" },
  past_due: { label: "Renovación pendiente", tone: "warning" },
  canceled: { label: "Cancelada", tone: "neutral" },
};

const EMPTY_FORM = {
  plan: "",
  reason: "",
  admin_notes: "",
};

export default function AdminSellers() {
  usePageTitle("Vendedores");
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ results: [], count: 0 });
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const paramsString = searchParams.toString();
  const page = Number(searchParams.get("page") || 1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/admin/sellers/", {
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

  useEffect(() => {
    let active = true;
    api
      .get("/plans/")
      .then((response) => {
        if (active) setPlans(response.data || []);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const openActivate = (seller) => {
    const defaultPlan =
      seller.subscription?.plan?.id || plans[0]?.id || "";
    setForm({ ...EMPTY_FORM, plan: String(defaultPlan) });
    setModal({ type: "activate", seller });
  };

  const openSuspend = (seller) => {
    setForm(EMPTY_FORM);
    setModal({ type: "suspend", seller });
  };

  const openNotes = (seller) => {
    setForm({ ...EMPTY_FORM, admin_notes: seller.admin_notes || "" });
    setModal({ type: "notes", seller });
  };

  const openChangePlan = (seller) => {
    setForm({
      ...EMPTY_FORM,
      plan: String(seller.subscription?.plan?.id || plans[0]?.id || ""),
    });
    setModal({ type: "plan", seller });
  };

  const submitModal = async (event) => {
    event.preventDefault();
    if (!modal) return;
    setSubmitting(true);
    try {
      if (modal.type === "activate") {
        if (!form.plan) {
          toast.error("Selecciona el plan con el que activarás la cuenta.");
          return;
        }
        await api.post(`/admin/sellers/${modal.seller.id}/activate/`, {
          plan: Number(form.plan),
        });
        const planName =
          plans.find((plan) => String(plan.id) === String(form.plan))?.name ||
          "seleccionado";
        toast.success(
          `Cuenta activada por 1 mes con el plan ${planName}. Sus anuncios vuelven a mostrarse.`,
        );
      } else if (modal.type === "plan") {
        if (!form.plan) {
          toast.error("Selecciona el nuevo plan.");
          return;
        }
        await api.post(`/admin/sellers/${modal.seller.id}/set-plan/`, {
          plan: Number(form.plan),
        });
        const planName =
          plans.find((plan) => String(plan.id) === String(form.plan))?.name ||
          "seleccionado";
        toast.success(
          `Plan cambiado a ${planName}. El periodo actual y los días restantes se mantuvieron.`,
        );
      } else if (modal.type === "notes") {
        await api.post(`/admin/sellers/${modal.seller.id}/notes/`, {
          admin_notes: form.admin_notes,
        });
        toast.success(`Notas guardadas para ${modal.seller.display_name}.`);
      } else {
        await api.post(`/admin/sellers/${modal.seller.id}/suspend/`, {
          reason: form.reason,
        });
        toast.success(
          `Cuenta suspendida. Los anuncios de ${modal.seller.display_name} quedaron ocultos.`,
        );
      }
      setModal(null);
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleVerify = async (seller) => {
    try {
      await api.post(`/admin/sellers/${seller.id}/verify/`, {
        verified: !seller.is_verified,
      });
      toast.success(
        seller.is_verified
          ? "Verificación retirada."
          : "Vendedor marcado como verificado.",
      );
      await load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const modalCopy = {
    activate: {
      title: "Activar suscripción",
      description: `Selecciona el plan con el que activarás a ${modal?.seller?.display_name}. La cuenta quedará activa por 1 mes desde hoy.`,
      submit: "Activar por 1 mes",
      buttonClass: "btn-primary",
    },
    plan: {
      title: "Cambiar plan",
      description: `Cambia el plan de ${modal?.seller?.display_name} sin reiniciar el periodo actual. El vencimiento y los días restantes se conservan.`,
      submit: "Cambiar plan",
      buttonClass: "btn-primary",
    },
    suspend: {
      title: "Suspender vendedor",
      description: `Los anuncios de ${modal?.seller?.display_name} se ocultarán hasta que reactives su cuenta.`,
      submit: "Suspender cuenta",
      buttonClass: "btn-danger",
    },
    notes: {
      title: "Notas del vendedor",
      description: `Información interna sobre ${modal?.seller?.display_name}. Solo la ve el equipo administrador.`,
      submit: "Guardar notas",
      buttonClass: "btn-primary",
    },
  };

  const copy = modal ? modalCopy[modal.type] : modalCopy.activate;

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Administración"
        title="Vendedores"
        subtitle="Activa, suspende y verifica las cuentas que publican inmuebles."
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
            placeholder="Buscar por nombre, correo o teléfono..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" className="btn btn-secondary btn-sm">
            Buscar
          </button>
        </form>
        <label className="toolbar-select">
          <span>Suscripción</span>
          <select
            value={searchParams.get("subscription_status") || ""}
            onChange={(event) =>
              updateParam("subscription_status", event.target.value)
            }
          >
            <option value="">Todas</option>
            <option value="active">Activas</option>
            <option value="attention">Requieren atención</option>
            <option value="trialing">En prueba</option>
            <option value="suspended">Suspendidas</option>
            <option value="expired">Vencidas</option>
          </select>
        </label>
      </div>

      {loading ? (
        <PageLoading label="Cargando vendedores..." />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No hay vendedores con esos filtros"
          text="Prueba con otra búsqueda o limpia los filtros."
        />
      ) : (
        <>
          <div className="table-wrap panel-table">
            <table className="data-table data-table-sellers">
              <thead>
                <tr>
                  <th>Vendedor</th>
                  <th>Suscripción</th>
                  <th>Anuncios</th>
                  <th>Contactos</th>
                  <th>Notas</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.results.map((seller) => {
                  const subscription = seller.subscription;
                  const meta =
                    STATUS_META[subscription?.effective_status] ||
                    STATUS_META.canceled;
                  const needsAttention =
                    !subscription || !subscription.has_access;
                  return (
                    <tr
                      key={seller.id}
                      className={needsAttention ? "row-attention" : ""}
                    >
                      <td>
                        <div className="table-person">
                          <span className="avatar avatar-sm">
                            {seller.display_name
                              .split(" ")
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join("")
                              .toUpperCase()}
                          </span>
                          <div>
                            <strong>
                              {seller.display_name}{" "}
                              {seller.is_verified && (
                                <BadgeCheck
                                  size={15}
                                  className="verified-icon"
                                  title="Verificado"
                                />
                              )}
                            </strong>
                            <span className="table-sub">{seller.email}</span>
                            <span className="table-sub">
                              {seller.phone || "Sin teléfono"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="subscription-cell">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <strong>{subscription?.plan?.name || "Sin plan"}</strong>
                          {subscription && (
                            <span>
                              Vence: {formatDate(subscription.current_period_end)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="number-cell">
                          <strong>{seller.properties_public}</strong>
                          <span>visibles</span>
                          <span className="table-sub">
                            {seller.properties_published} publicados
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="number-cell">
                          <strong>{seller.leads_total}</strong>
                          <span>recibidos</span>
                        </div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`notes-cell ${seller.admin_notes ? "has-notes" : ""}`}
                          onClick={() => openNotes(seller)}
                          title={
                            seller.admin_notes
                              ? "Ver o editar notas"
                              : "Agregar notas"
                          }
                        >
                          <StickyNote size={15} />
                          {seller.admin_notes ? "Con notas" : "Agregar"}
                        </button>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => openActivate(seller)}
                          >
                            <PlayCircle size={14} /> Activar
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => openChangePlan(seller)}
                            disabled={!subscription}
                            title={
                              subscription
                                ? "Cambiar plan sin reiniciar el periodo"
                                : "Primero activa una suscripción"
                            }
                          >
                            <RefreshCw size={14} /> Plan
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => openSuspend(seller)}
                          >
                            <PauseCircle size={14} /> Suspender
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title={
                              seller.is_verified
                                ? "Quitar verificación"
                                : "Verificar vendedor"
                            }
                            onClick={() => toggleVerify(seller)}
                          >
                            <BadgeCheck size={16} />
                          </button>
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

      {modal && (
        <Modal
          open
          onClose={() => setModal(null)}
          title={copy.title}
          description={copy.description}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setModal(null)}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="seller-action-form"
                className={`btn ${copy.buttonClass}`}
                disabled={submitting}
              >
                {submitting ? "Procesando..." : copy.submit}
              </button>
            </>
          }
        >
          <form id="seller-action-form" onSubmit={submitModal} className="modal-form">
            {modal.type === "activate" ? (
              <>
                <div className="modal-seller">
                  <CreditCard size={20} />
                  <div>
                    <strong>{modal.seller.display_name}</strong>
                    <span>
                      Plan actual:{" "}
                      {modal.seller.subscription?.plan?.name || "Sin plan"} ·{" "}
                      {modal.seller.email}
                    </span>
                  </div>
                </div>

                <label className="field">
                  <span>Plan de activación</span>
                  <select
                    required
                    value={form.plan}
                    onChange={(event) =>
                      setForm({ ...form, plan: event.target.value })
                    }
                  >
                    <option value="">Selecciona un plan</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} — {formatMoney(plan.price, plan.currency)}
                        /mes
                      </option>
                    ))}
                  </select>
                </label>

                {modal.seller.subscription?.current_period_end && (
                  <p className="modal-note">
                    Vencimiento actual:{" "}
                    {formatDate(modal.seller.subscription.current_period_end)}. Al
                    activar de nuevo, el periodo comenzará hoy y durará 1 mes.
                  </p>
                )}

                <p className="modal-note">
                  La suscripción se asigna automáticamente durante 1 mes. El cobro
                  se coordina fuera de la plataforma; aquí no se registra ningún
                  pago.
                </p>
              </>
            ) : modal.type === "plan" ? (
              <>
                <div className="modal-seller">
                  <RefreshCw size={20} />
                  <div>
                    <strong>{modal.seller.display_name}</strong>
                    <span>
                      Plan actual:{" "}
                      {modal.seller.subscription?.plan?.name || "Sin plan"} ·{" "}
                      {modal.seller.email}
                    </span>
                  </div>
                </div>

                <label className="field">
                  <span>Nuevo plan</span>
                  <select
                    required
                    value={form.plan}
                    onChange={(event) =>
                      setForm({ ...form, plan: event.target.value })
                    }
                  >
                    <option value="">Selecciona un plan</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} — {formatMoney(plan.price, plan.currency)}
                        /mes
                      </option>
                    ))}
                  </select>
                </label>

                {modal.seller.subscription?.current_period_end && (
                  <p className="modal-note">
                    Vencimiento actual:{" "}
                    {formatDate(modal.seller.subscription.current_period_end)}.
                    Al cambiar de plan se conservan esta fecha y los días
                    restantes.
                  </p>
                )}

                <p className="modal-note">
                  Usa esta opción si te equivocaste al elegir el plan. No reinicia
                  el contador del mes ni cobra un nuevo periodo.
                </p>
              </>
            ) : modal.type === "notes" ? (
              <>
                <div className="modal-seller">
                  <StickyNote size={20} />
                  <div>
                    <strong>{modal.seller.display_name}</strong>
                    <span>{modal.seller.email}</span>
                  </div>
                </div>

                <label className="field">
                  <span>Notas internas</span>
                  <textarea
                    rows="6"
                    placeholder="Ej. Prefiere contacto por WhatsApp, renovó el plan Profesional, datos de seguimiento..."
                    value={form.admin_notes}
                    onChange={(event) =>
                      setForm({ ...form, admin_notes: event.target.value })
                    }
                  />
                </label>
                <p className="modal-note">
                  Estas notas nunca se muestran al vendedor ni en el catálogo
                  público.
                </p>
              </>
            ) : (
              <>
                <div className="modal-seller danger">
                  <PauseCircle size={20} />
                  <div>
                    <strong>{modal.seller.display_name}</strong>
                    <span>
                      {modal.seller.properties_published} anuncios publicados ·{" "}
                      {modal.seller.properties_public} visibles ahora
                    </span>
                  </div>
                </div>

                <label className="field">
                  <span>Motivo de la suspensión</span>
                  <textarea
                    rows="3"
                    placeholder="Ej. Suscripción de diciembre no renovada"
                    value={form.reason}
                    onChange={(event) =>
                      setForm({ ...form, reason: event.target.value })
                    }
                  />
                </label>
                <p className="modal-note">
                  La cuenta y sus anuncios se conservan. Al activar de nuevo la
                  suscripción, volverán a mostrarse automáticamente.
                </p>
              </>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
