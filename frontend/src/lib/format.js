import { useEffect } from "react";

const numberFormatter = new Intl.NumberFormat("es-CU", {
  maximumFractionDigits: 0,
});

export function formatMoney(value, currency = "USD") {
  const amount = Number(value || 0);
  return `${numberFormatter.format(amount)} ${currency}`;
}

export function formatCompact(value) {
  return numberFormatter.format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-CU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-CU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function timeAgo(value) {
  if (!value) return "";
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "hace un momento";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `hace ${days} d`;
  return formatDate(value);
}

export function whatsappLink(phone, text = "") {
  if (!phone) return null;
  let digits = String(phone).replace(/\D/g, "");
  if (digits.length === 8) digits = `53${digits}`;
  if (!digits) return null;
  const suffix = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${suffix}`;
}

export function phoneLink(phone) {
  if (!phone) return null;
  return `tel:${String(phone).replace(/[^\d+]/g, "")}`;
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · CubaPlace` : "CubaPlace · Inmuebles en Cuba";
  }, [title]);
}

export function classNames(...values) {
  return values.filter(Boolean).join(" ");
}
