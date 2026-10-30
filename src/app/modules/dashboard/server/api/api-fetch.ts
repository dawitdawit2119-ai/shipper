import { ApiError, apiFetchJson, type AuthFetchInit } from "@/lib/api-client";

/**
 * Thin wrapper used by the dashboard / claims / ratings / settings modules.
 *
 * All network calls go through the shared `apiFetchJson` / `authFetch` in
 * src/lib/api-client.ts (auth headers, single-flight token refresh, 403 onboarding
 * redirect). This file adds no refresh logic of its own. Errors are the shared
 * `ApiError` (status, code, fields, retryAfter), re-exported here for convenience.
 */
export { ApiError };

export function apiFetch<T>(endpoint: string, options: AuthFetchInit = {}): Promise<T> {
  return apiFetchJson<T>(endpoint, options);
}

export function toQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.append(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Generic CUD envelope: `{ status, success_message, error_message, result }`. */
export type CudResponse<T> = {
  status: boolean;
  success_message?: string | null;
  error_message?: string | null;
  result: T | null;
};

export type Paginated<T> = {
  status?: boolean;
  message?: string | null;
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
};

/** Decimal values come back as strings; tolerate numbers and nulls. */
export type Money = string | number;

export function toNumber(v: Money | null | undefined): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}
