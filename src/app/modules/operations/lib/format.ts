import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

/** Backend Decimals arrive as strings ("1234.50"); accept both. */
export type MoneyValue = string | number | null | undefined;

export function toNumber(value: MoneyValue): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Money with exactly 2 decimals, e.g. "ETB 12,345.00". */
export function formatMoney(value: MoneyValue, currency = "ETB"): string {
  const n = toNumber(value);
  try {
    return formatCurrency(n, currency || "ETB", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  } catch {
    // Unknown currency code or locale: plain number + code
    return `${currency} ${formatNumber(n, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

/** Parse "YYYY-MM-DD" as a local date (avoids the UTC off-by-one shift). */
export function parseDateOnly(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

export function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = parseDateOnly(value);
  if (Number.isNaN(d.getTime())) return "—";
  return formatDate(d);
}

export function fmtDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return formatDate(d, { hour: "2-digit", minute: "2-digit" });
}

export function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** ISO datetime -> value for <input type="datetime-local"> (local time). */
export function isoToLocalInput(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value -> ISO string with timezone (UTC). */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** "under_assessment" -> "Under assessment" (fallback when no translation). */
export function humanize(value: string): string {
  const s = value.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
