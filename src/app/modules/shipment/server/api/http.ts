/**
 * Shared HTTP helpers for the shipment module, on top of the app-wide
 * authFetch (single-flight token refresh, Accept-Language, credentials).
 */
import { apiFetchJson, authFetch, toApiError, ApiError, isApiError } from "@/lib/api-client";

export { ApiError, isApiError };

export function apiJson<T>(endpoint: string, init?: RequestInit): Promise<T> {
  return apiFetchJson<T>(endpoint, init);
}

export function apiJsonBody<T>(endpoint: string, method: string, body?: unknown): Promise<T> {
  return apiFetchJson<T>(endpoint, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Fetch a binary endpoint (PDF etc.) and hand it to the browser as a download. */
export async function downloadFile(endpoint: string, fallbackName: string): Promise<void> {
  const response = await authFetch(endpoint, { headers: { Accept: "application/pdf" } });
  if (!response.ok) throw await toApiError(response);
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const fileName = match ? decodeURIComponent(match[1]) : fallbackName;
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

export function buildQuery(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      value.forEach((v) => sp.append(key, String(v)));
    } else {
      sp.append(key, String(value));
    }
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}

/** Backend LocationEnum values (platform-backend src/domain/enums/location.py). */
const LOCATION_ENUM_MAP: Record<string, string> = {
  "addis ababa": "Addis Ababa",
  adama: "Adama",
  dukem: "Dukem",
  bishoftu: "Bishoftu",
  hawassa: "Hawassa",
  shashemene: "Shashemene",
  djibouti: "Djibouti",
  "debre zeit": "debre_zeit",
  "djibouti port": "Djibouti Port",
};

/** Form value ("addis_ababa") or API value ("Addis Ababa") -> backend enum value. */
export function toBackendLocation(value?: string | null): string | undefined {
  if (!value) return undefined;
  const key = value.trim().toLowerCase().replace(/_/g, " ");
  return LOCATION_ENUM_MAP[key];
}

/** Backend enum value -> form value ("Addis Ababa" -> "addis_ababa"). */
export function toFormLocation(value?: string | null): string {
  if (!value) return "";
  return value.trim().toLowerCase().replace(/\s+/g, "_");
}

export function formatLocationLabel(value?: string | null): string {
  if (!value) return "—";
  return value
    .replace(/_/g, " ")
    .split(" ")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Decimal strings from the backend -> number (NaN-safe). */
export function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function errorCode(err: unknown): string | undefined {
  return isApiError(err) ? err.code : undefined;
}

export function errorStatus(err: unknown): number | undefined {
  return isApiError(err) ? err.status : undefined;
}
