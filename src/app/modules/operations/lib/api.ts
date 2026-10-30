import { apiFetchJson } from "@/lib/api-client";

export { ApiError, isApiError } from "@/lib/api-client";

/**
 * JSON helpers for the finance / operations modules, on top of the shared
 * `apiFetchJson` (auth headers, token refresh + one retry, ApiError with the
 * backend's `error` message on non-2xx).
 */
export function apiGet<T>(endpoint: string): Promise<T> {
  return apiFetchJson<T>(endpoint);
}

export function apiSend<T>(
  endpoint: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  return apiFetchJson<T>(endpoint, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") sp.append(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}
