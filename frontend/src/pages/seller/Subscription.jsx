import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CreditCard,
  Landmark,
  MessageCircle,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { api, getErrorMessage } from "../../lib/api";
import { formatDate, formatMoney, usePageTitle, whatsappLink } from "../../lib/format";
import { DashHeader } from "../../components/DashHeader";
import { Badge } from "../../components/Badge";
import { PageLoading } from "../../components/Spinner";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";

const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "5356203081";
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "pedroglzzz08@gmail.com";
const FALLBACK_CARD_NUMBER = import.meta.env.VITE_BILLING_CARD_NUMBER || "";
const FALLBACK_CARD_HOLDER = import.meta.env.VITE_BILLING_CARD_HOLDER || "";

const STATUS_META = {
  active: { label: "Activa", tone: "success" },
  trialing: { label: "Prueba", tone: "info" },
  suspended: { label: "Suspendida", tone: "danger" },
  expired: { label: "Vencida", tone: "danger" },
  past_due: { label: "Renovación pendiente", tone: "warning" },
  canceled: { label: "Cancelada", tone: "neutral" },
};

export default function Subscription() {
  usePageTitle("Mi suscripción");
  const toast = useToast();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/my/subscription/")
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

  if (loading) return <PageLoading label="Cargando suscripción..." />;
  if (error) return <div className="alert alert-error">{error}</div>;

  const subscription = data?.subscription;
  const plans = data?.plans || [];
  const transferDetails = data?.transfer_details || {};
  const cardNumber = transferDetails.card_number || FALLBACK_CARD_NUMBER;
  const cardHolder = transferDetails.card_holder || FALLBACK_CARD_HOLDER;
  const supportWhatsapp = transferDetails.contact_phone || SUPPORT_WHATSAPP;
  const supportEmail = transferDetails.contact_email || SUPPORT_EMAIL;
  const statusMeta =
    STATUS_META[subscription?.effective_status] || STATUS_META.canceled;
  const isAdmin = user?.is_staff;
  const isPermanent = isAdmin || subscription?.is_permanent;

  const requestPlan = (plan) => {
    const message = `Hola, quiero activar el plan ${plan.name} de CubaPlace (${formatMoney(
      plan.price,
      plan.currency,
    )}/mes). Realizo el pago por Transfermóvil a la tarjeta BPA. Mi correo es ${
      subscription?.seller_email || ""
    }.`;
    const link = whatsappLink(supportWhatsapp, message);
    if (link) window.open(link, "_blank", "noreferrer");
    else window.location.href = `mailto:${supportEmail}?subject=Quiero activar el plan ${plan.name}`;
    toast.info("Coordina la transferencia y el administrador activará tu plan.");
  };

  return (
    <div className="dash-page">
      <DashHeader
        eyebrow="Suscripción"
        title="Mi suscripción"
        subtitle="Tu plan mantiene tus anuncios visibles en el catálogo. El pago es mensual por transferencia."
        actions={
          <a href={`mailto:${supportEmail}`} className="btn btn-secondary">
            <MessageCircle size={16} /> Hablar con soporte
          </a>
        }
      />

      {!isPermanent && !subscription?.has_access && (
        <div className="banner banner-danger">
          <span className="banner-icon">
            <TriangleAlert size={20} />
          </span>
          <div>
            <strong>Tus anuncios están ocultos</strong>
            <p>
              Activa o renueva tu plan para que vuelvan a aparecer en el catálogo
              público. No pierdes ningún dato.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => requestPlan(plans[0])}
            disabled={!plans.length}
          >
            Renovar ahora
          </button>
        </div>
      )}

      <div className="subscription-grid">
        <section className="panel current-plan">
          <div className="panel-head">
            <div>
              <h2>Plan actual</h2>
              <p>Estado de tu suscripción con CubaPlace.</p>
            </div>
            <Badge tone={statusMeta.tone} dot>
              {statusMeta.label}
            </Badge>
          </div>

          {subscription ? (
            <>
              <div className="current-plan-name">
                <span className="plan-icon">
                  <CreditCard size={22} />
                </span>
                <div>
                  <strong>{subscription.plan.name}</strong>
                  <span>
                    {formatMoney(
                      subscription.plan.price,
                      subscription.plan.currency,
                    )}{" "}
                    / mes
                  </span>
                </div>
              </div>

              <div className="plan-meta-grid">
                <div>
                  <span>Inicio del periodo</span>
                  <strong>{formatDate(subscription.current_period_start)}</strong>
                </div>
                <div>
                  <span>Próximo vencimiento</span>
                  <strong>
                    {isPermanent || !subscription.current_period_end
                      ? "Sin vencimiento"
                      : formatDate(subscription.current_period_end)}
                  </strong>
                </div>
                <div>
                  <span>Días restantes</span>
                  <strong>
                    {isPermanent ? "Permanente" : `${subscription.days_left} días`}
                  </strong>
                </div>
                <div>
                  <span>Anuncios permitidos</span>
                  <strong>
                    {isPermanent || subscription.plan.max_active_listings === 0
                      ? "Ilimitados"
                      : subscription.plan.max_active_listings}
                  </strong>
                </div>
              </div>

              <div className="plan-limits">
                <span>
                  <ShieldCheck size={15} />{" "}
                  {isPermanent
                    ? "Fotos ilimitadas por anuncio"
                    : `Hasta ${subscription.plan.max_images_per_property} fotos por anuncio`}
                </span>
                <span>
                  <CalendarClock size={15} />{" "}
                  {isPermanent
                    ? "Acceso permanente de administrador"
                    : "Renovación manual cada mes"}
                </span>
              </div>
            </>
          ) : (
            <p className="muted">
              Aún no tienes una suscripción. Elige un plan para empezar a publicar.
            </p>
          )}
        </section>

        {!isAdmin && (
          <section className="panel payment-help">
          <div className="panel-head">
            <div>
              <h2>¿Cómo pago?</h2>
              <p>Transferencia mensual por Transfermóvil a una tarjeta BPA.</p>
            </div>
          </div>

          <div className="billing-card">
            <span className="billing-card-icon">
              <Landmark size={20} />
            </span>
            <div>
              <span>Tarjeta BPA</span>
              <strong>{cardNumber || "Configura el número de tarjeta"}</strong>
              {cardHolder && <span>A nombre de {cardHolder}</span>}
            </div>
          </div>

          <ol className="payment-steps">
            <li>
              <span>1</span>
              <div>
                <strong>Elige el plan que pagaste</strong>
                <p>Revisa las opciones y solicita el que corresponda a tu transferencia.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>Transfiere por Transfermóvil</strong>
                <p>
                  Envía el importe mensual a la tarjeta BPA indicada arriba. El
                  pago se coordina directamente con el administrador.
                </p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>Envía el comprobante</strong>
                <p>Comparte el comprobante por WhatsApp o correo para confirmar tu pago.</p>
              </div>
            </li>
            <li>
              <span>4</span>
              <div>
                <strong>Activación por 1 mes</strong>
                <p>
                  El administrador activa tu cuenta con el plan pagado y tus
                  anuncios vuelven a mostrarse.
                </p>
              </div>
            </li>
          </ol>
          <div className="payment-help-actions">
            <a
              href={whatsappLink(supportWhatsapp, "Hola, necesito ayuda con mi suscripción de CubaPlace.")}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp btn-block"
            >
              <MessageCircle size={17} /> WhatsApp de soporte
            </a>
            <a href={`mailto:${supportEmail}`} className="btn btn-secondary btn-block">
              {supportEmail}
            </a>
          </div>
        </section>
        )}
      </div>

      {!isAdmin && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Planes disponibles</h2>
              <p>Precios mensuales en CUP. El administrador activa el plan que pagaste.</p>
            </div>
          </div>

        <div className="plan-grid">
          {plans.map((plan) => {
            const isCurrent = subscription?.plan?.id === plan.id;
            const recommended = plan.slug === "profesional";
            return (
              <article
                key={plan.id}
                className={`plan-card ${recommended ? "is-recommended" : ""} ${
                  isCurrent ? "is-current" : ""
                }`}
              >
                {recommended && <span className="plan-ribbon">Más popular</span>}
                <h3>{plan.name}</h3>
                <p className="plan-description">{plan.description}</p>
                <div className="plan-price">
                  {formatMoney(plan.price, plan.currency)}
                  <span>/mes</span>
                </div>
                <ul className="plan-features">
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <Check size={15} /> {feature}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`btn btn-block ${
                    recommended ? "btn-primary" : "btn-secondary"
                  }`}
                  onClick={() => requestPlan(plan)}
                  disabled={isCurrent}
                >
                  {isCurrent ? "Plan actual" : "Solicitar plan"}
                  {!isCurrent && <ArrowRight size={15} />}
                </button>
              </article>
            );
          })}
        </div>
        </section>
      )}
    </div>
  );
}
