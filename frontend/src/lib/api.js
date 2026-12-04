import axios from "axios";
import { Capacitor } from "@capacitor/core";

const NATIVE_API_URL = "https://cubaplace-api.onrender.com/api";
const configuredApiUrl = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

// En Android no existe el Worker de Cloudflare que proxifica /api, así que la
// app nativa siempre necesita una URL absoluta. Si el build de Android no trae
// VITE_API_URL, se usa la API de producción como respaldo seguro.
const API_URL = Capacitor.isNativePlatform()
  ? /^https?:\/\//i.test(configuredApiUrl)
    ? configuredApiUrl
    : NATIVE_API_URL
  : configuredApiUrl || (import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api");

const ACCESS_KEY = "cubaplace_access";
const REFRESH_KEY = "cubaplace_refresh";

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(access, refresh) {
    if (access) localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = tokenStore.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall =
      original?.url?.includes("/auth/refresh/") ||
      original?.url?.includes("/auth/login/");

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthCall &&
      tokenStore.refresh
    ) {
      original._retry = true;
      try {
        if (!refreshing) {
          refreshing = axios
            .post(`${API_URL}/auth/refresh/`, { refresh: tokenStore.refresh })
            .then(({ data }) => {
              tokenStore.set(data.access, data.refresh);
              return data.access;
            })
            .finally(() => {
              refreshing = null;
            });
        }
        const access = await refreshing;
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        tokenStore.clear();
        window.dispatchEvent(new Event("auth:logout"));
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error, fallback = "Algo salió mal. Inténtalo de nuevo.") {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (Array.isArray(data)) return data.join(" ");
  const [field, messages] = Object.entries(data)[0] || [];
  if (!field) return fallback;
  const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
  return text;
}
