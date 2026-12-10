import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck2,
  Fingerprint,
  Package,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Seo } from "../components/Seo";

const RELEASE_PAGE = "https://github.com/XeNtAMH/CubaPlace/releases/latest";
// Espejo alojado en el mismo dominio del proyecto (Cloudflare Workers).
const MIRROR_APK =
  "https://cubaplace.pedroglzzz08.workers.dev/descargas/CubaPlace-1.0.0.apk";
const VERSION = "1.0.0";
const SIZE = "4,04 MB";
const SHA256 =
  "B51C272EF36EA7EBFE96252E3D135B387F56039635DAD267EE2CA7F631E48550";

const STEPS = [
  {
    title: "Descarga el APK",
    text: "Usa cualquiera de los dos botones: el archivo de GitHub y el alojado en Cloudflare son idénticos.",
  },
  {
    title: "Abre el archivo",
    text: "Hazlo desde la notificación de descarga o desde la app Archivos de tu teléfono.",
  },
  {
    title: "Permite la instalación",
    text: "Android pedirá activar “Instalar apps desconocidas” para Chrome o Archivos. Actívalo y vuelve atrás.",
  },
  {
    title: "Confirma e instala",
    text: "Si Play Protect avisa, toca “Más detalles” y luego “Instalar de todos modos”. Después abre CubaPlace.",
  },
];

const FAQ = [
  {
    question: "¿Es gratis?",
    answer:
      "Sí. Descargar y usar CubaPlace es gratis para quien busca o alquila. Los vendedores pagan su plan desde la web.",
  },
  {
    question: "¿Necesito una cuenta?",
    answer:
      "Para explorar inmuebles, no. Solo necesitas cuenta si quieres publicar una propiedad o gestionar anuncios.",
  },
  {
    question: "¿Se actualiza sola?",
    answer:
      "No. Cuando publiquemos una versión nueva, descárgala desde esta misma página. Android la actualiza sin borrar tus datos.",
  },
  {
    question: "¿Por qué no está en Google Play?",
    answer:
      "La distribución es directa desde CubaPlace. Google Play exige una cuenta de desarrollador de pago, así que por ahora el APK se publica aquí y en GitHub.",
  },
];

export default function DownloadPage() {
  const [copied, setCopied] = useState(false);

  const copyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(SHA256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Si el navegador bloquea el portapapeles, el hash sigue visible.
    }
  };

  return (
    <>
      <Seo
        title="Descargar CubaPlace para Android"
        description="Descarga gratis la app de CubaPlace para Android. Versión 1.0.0, 4,04 MB, Android 7 o superior. Instrucciones, SHA-256 y aviso de Play Protect."
        path="/descargar"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "CubaPlace",
          applicationCategory: "LifestyleApplication",
          operatingSystem: "Android 7.0 o superior",
          softwareVersion: VERSION,
          fileSize: "4.04MB",
          inLanguage: "es-CU",
          url: `${window.location.origin}/descargar`,
          downloadUrl: `${window.location.origin}${MIRROR_APK}`,
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
        }}
      />

      <section className="section download-page">
        <div className="container">
          <div className="download-hero">
            <div className="download-hero-copy">
              <span className="eyebrow">
                <Smartphone size={14} /> App para Android
              </span>
              <h1>CubaPlace en tu teléfono.</h1>
              <p className="download-lead">
                La misma web, ahora como app. Explora casas, apartamentos y
                terrenos en Cuba y contacta directo al vendedor por WhatsApp.
              </p>

              <div className="download-actions">
                <a
                  className="btn btn-accent"
                  href={RELEASE_PAGE}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download size={18} /> Descargar APK
                </a>
                <a className="btn btn-secondary" href={MIRROR_APK} download>
                  <Smartphone size={18} /> Descargar desde CubaPlace
                </a>
              </div>

              <div className="download-meta">
                <span>
                  <Package size={14} /> Versión {VERSION}
                </span>
                <span>
                  <FileCheck2 size={14} /> {SIZE}
                </span>
                <span>
                  <Smartphone size={14} /> Android 7.0 o superior
                </span>
                <span>
                  <ShieldCheck size={14} /> Gratis y sin anuncios
                </span>
              </div>

              <div className="download-note">
                <CheckCircle2 size={17} />
                <span>
                  El botón “Descargar desde CubaPlace” baja el APK directamente
                  del dominio de CubaPlace alojado en Cloudflare. Es el mismo
                  archivo que publicamos en GitHub.
                </span>
              </div>
            </div>

            <div className="download-hero-visual" aria-hidden="true">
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

          <div className="download-grid">
            <article className="panel download-card">
              <h2>
                <Fingerprint size={18} /> Ficha de la versión
              </h2>
              <div className="download-specs">
                <div>
                  <span>Versión</span>
                  <strong>{VERSION}</strong>
                </div>
                <div>
                  <span>Tamaño</span>
                  <strong>{SIZE}</strong>
                </div>
                <div>
                  <span>Android mínimo</span>
                  <strong>7.0 (API 24)</strong>
                </div>
                <div>
                  <span>Paquete</span>
                  <strong>com.cubaplace.mobile</strong>
                </div>
                <div>
                  <span>Firma</span>
                  <strong>CN=CubaPlace</strong>
                </div>
                <div>
                  <span>Servidor de descarga</span>
                  <strong>CubaPlace · Cloudflare</strong>
                </div>
              </div>
            </article>

            <article className="panel download-card">
              <h2>
                <ShieldCheck size={18} /> Verifica el archivo
              </h2>
              <p className="download-card-text">
                Compara el SHA-256 del APK que descargaste con este valor. Si
                coincide, el archivo está completo y no se ha modificado.
              </p>
              <div className="checksum-box">
                <code>{SHA256}</code>
                <button
                  type="button"
                  className="checksum-copy"
                  onClick={copyChecksum}
                  aria-label="Copiar SHA-256"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copied ? "Copiado" : "Copiar"}</span>
                </button>
              </div>
              <p className="download-small">En Windows (PowerShell):</p>
              <pre className="download-code">
                <code>Get-FileHash .\CubaPlace-1.0.0.apk -Algorithm SHA256</code>
              </pre>
              <a
                className="download-release-link"
                href={RELEASE_PAGE}
                target="_blank"
                rel="noreferrer"
              >
                Ver la publicación en GitHub <ExternalLink size={14} />
              </a>
            </article>
          </div>

          <article className="panel download-card download-steps-card">
            <h2>
              <Download size={18} /> Cómo instalarla
            </h2>
            <ol className="download-steps">
              {STEPS.map((step, index) => (
                <li key={step.title} className="download-step">
                  <span className="download-step-number">{index + 1}</span>
                  <div>
                    <strong>{step.title}</strong>
                    <p>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="download-warning">
              <AlertTriangle size={20} />
              <div>
                <strong>Play Protect puede avisar.</strong> Como la app no está
                en Google Play, Android puede decir que no ha podido analizarla
                o que es “no segura”. Es el aviso normal para apps instaladas
                fuera de la tienda: no significa que tenga un virus. Descarga
                siempre desde esta página.
              </div>
            </div>
          </article>

          <article className="panel download-card">
            <h2>
              <CheckCircle2 size={18} /> Preguntas frecuentes
            </h2>
            <dl className="download-faq">
              {FAQ.map((item) => (
                <div key={item.question}>
                  <dt>{item.question}</dt>
                  <dd>{item.answer}</dd>
                </div>
              ))}
            </dl>
            <p className="download-back">
              <Link to="/">Volver al inicio</Link>
              <span aria-hidden="true">·</span>
              <Link to="/privacidad">Privacidad</Link>
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
