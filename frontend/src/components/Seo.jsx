import { useEffect } from "react";

const SITE_NAME = "CubaPlace";
const DEFAULT_DESCRIPTION =
  "CubaPlace: casas, apartamentos y terrenos en Cuba. Explora sin registrarte y contacta directo al vendedor.";
const DEFAULT_IMAGE = "/og-image.png";

function absoluteUrl(path) {
  if (!path) return window.location.origin;
  if (/^https?:\/\//i.test(path)) return path;
  return `${window.location.origin}${path.startsWith("/") ? "" : "/"}${path}`;
}

function upsertMeta(attribute, key, content) {
  if (!content) return null;
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
  return element;
}

function upsertLink(rel, href) {
  if (!href) return null;
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
  return element;
}

function formatTitle(title) {
  if (!title) return `${SITE_NAME} · Inmuebles en Cuba`;
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
}

/**
 * Metadatos SEO por página para la SPA.
 *
 * No sustituye a un render del lado del servidor, pero cubre título,
 * descripción, canónica, Open Graph, Twitter y datos estructurados para los
 * rastreadores que ejecutan JavaScript.
 */
export function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image,
  type = "website",
  noindex = false,
  jsonLd = null,
}) {
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const pageTitle = formatTitle(title);
    const canonical = absoluteUrl(
      path || `${window.location.pathname}${window.location.search}`,
    );
    const absoluteImage = absoluteUrl(image || DEFAULT_IMAGE);

    document.title = pageTitle;
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");
    upsertMeta("name", "author", SITE_NAME);
    upsertMeta("property", "og:title", pageTitle);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:locale", "es_CU");
    upsertMeta("property", "og:url", canonical);
    if (absoluteImage) upsertMeta("property", "og:image", absoluteImage);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", pageTitle);
    upsertMeta("name", "twitter:description", description);
    if (absoluteImage) upsertMeta("name", "twitter:image", absoluteImage);
    upsertLink("canonical", canonical);

    let script = document.getElementById("cubaplace-jsonld");
    if (jsonLdText) {
      if (!script) {
        script = document.createElement("script");
        script.id = "cubaplace-jsonld";
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = jsonLdText;
    } else if (script) {
      script.remove();
    }
  }, [title, description, path, image, type, noindex, jsonLdText]);

  return null;
}

/** Evita que el buscador indexe pantallas privadas o de autenticación. */
export function NoIndex() {
  useEffect(() => {
    upsertMeta("name", "robots", "noindex, nofollow");
  }, []);

  return null;
}
