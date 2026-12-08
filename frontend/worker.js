/**
 * Cloudflare Worker para CubaPlace.
 *
 * - Sirve la SPA compilada desde ./dist.
 * - Proxifica /api y /sitemap.xml hacia Render para que el frontend y la API
 *   compartan origen (sin CORS en el navegador).
 * - Añade cabeceras de seguridad y evita indexar rutas privadas.
 */

const PRIVATE_PATHS = [
  "/admin",
  "/vender",
  "/login",
  "/registro",
  "/recuperar-contrasena",
  "/restablecer-contrasena",
  "/verificar-correo",
];

// robots.txt se sirve como archivo estático desde ./dist para que Googlebot
// nunca reciba el "Disallow: /" que Render devuelve cuando el servicio duerme.
// Además se marca como no cacheable para que ningún borde de Cloudflare pueda
// conservar una copia antigua (pasó el 4/12: Google leyó 26 bytes obsoletos).
const PROXIED_PATHS = ["/api/", "/sitemap.xml"];

function normalizedOrigin(value) {
  return (value || "https://cubaplace-api.onrender.com").replace(/\/+$/, "");
}

function contentSecurityPolicy(apiOrigin) {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    `connect-src 'self' ${apiOrigin}`,
    "frame-src https://www.openstreetmap.org",
    "worker-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

function applySecurityHeaders(headers, apiOrigin) {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload",
  );
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("Content-Security-Policy", contentSecurityPolicy(apiOrigin));
  return headers;
}

async function proxyToApi(request, env, url) {
  const apiOrigin = normalizedOrigin(env.API_ORIGIN);
  const target = new URL(`${url.pathname}${url.search}`, apiOrigin);
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.set("X-Forwarded-Proto", url.protocol.replace(":", ""));
  // No reenviamos X-Forwarded-Host: Django debe validar el host real de Render.
  headers.delete("X-Forwarded-Host");

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }
  if (url.pathname === "/sitemap.xml") {
    init.cf = { cacheTtl: 3600, cacheEverything: true };
  }

  const response = await fetch(target, init);
  const responseHeaders = new Headers(response.headers);
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const apiOrigin = normalizedOrigin(env.API_ORIGIN);

    if (PROXIED_PATHS.some((path) => url.pathname.startsWith(path))) {
      return proxyToApi(request, env, url);
    }

    const response = await env.ASSETS.fetch(request);
    const headers = applySecurityHeaders(new Headers(response.headers), apiOrigin);

    if (url.pathname === "/robots.txt") {
      headers.set("Content-Type", "text/plain; charset=utf-8");
      headers.set("Cache-Control", "no-store, max-age=0");
    }

    const isPrivate = PRIVATE_PATHS.some(
      (path) => url.pathname === path || url.pathname.startsWith(`${path}/`),
    );
    if (isPrivate) {
      headers.set("X-Robots-Tag", "noindex, nofollow");
      headers.set("Cache-Control", "no-store");
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
