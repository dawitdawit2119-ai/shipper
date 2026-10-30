import type { TFunction } from "i18next";
import i18n from "@/i18n";
import { toNumber, type Money } from "../../server/api/api-fetch";

export function humanize(key: string | null | undefined): string {
  if (!key) return "—";
  return key
    .split("_")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Shipment / ship item / customs status label, falling back to a humanized key. */
export function statusLabel(t: TFunction, key: string | null | undefined): string {
  if (!key) return t("dashboard:status.unknown", { defaultValue: "Unknown" });
  return t(`dashboard:status.${key}`, { defaultValue: humanize(key) });
}

export function formatMoney(value: Money | null | undefined, currency = "ETB"): string {
  const n = toNumber(value);
  try {
    return new Intl.NumberFormat(i18n.language || "en", {
      style: "currency",
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${n.toLocaleString()} ${currency}`;
  }
}

export function formatCompactMoney(value: Money | null | undefined, currency = "ETB"): string {
  const n = toNumber(value);
  try {
    return `${new Intl.NumberFormat(i18n.language || "en", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(n)} ${currency}`;
  } catch {
    return `${n.toLocaleString()} ${currency}`;
  }
}

export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return "—";
  // Backend rates are 0..1
  return `${Math.round(rate * 1000) / 10}%`;
}

export function formatHours(t: TFunction, hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return "—";
  if (hours < 24) return t("dashboard:units.hours", { count: Math.round(hours * 10) / 10 });
  const days = Math.floor(hours / 24);
  const rest = Math.round(hours - days * 24);
  return rest
    ? t("dashboard:units.days_hours", { days, hours: rest })
    : t("dashboard:units.days", { count: days });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(i18n.language || "en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDay(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(i18n.language || "en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Local YYYY-MM-DD (not UTC) for <input type="date"> and the dashboard period. */
export function isoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function shipmentHref(shipId: number): string {
  return `/dashboard/shipments/placeholder?id=${shipId}`;
}
