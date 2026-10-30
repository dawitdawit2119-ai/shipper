import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import i18n from "@/i18n";
import {
  clearAuthStorage,
  getAuthToken,
  getStoredRefreshToken,
  setAccessToken,
  setStoredRefreshToken,
} from "@/lib/auth-token";

const rawEnvApiUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:8000";

// Normalize: remove trailing slash
const normalizedBase = rawEnvApiUrl.replace(/\/$/, "");

// Ensure `/api/v1` exists exactly once
export const API_URL = normalizedBase.endsWith("/api/v1")
  ? normalizedBase
  : `${normalizedBase}/api/v1`;

/* ------------------------------------------------------------------ errors */

/**
 * Backend errors come in two shapes:
 *   FastAPI:              { "detail": "..." } | { "detail": [{ loc, msg }] }
 *   CustomHTTPException:  { "error": "...", "code": "...", "status_code": 400 }
 *   Validation (422):     { "error": "Validation failed", "code": "VALIDATION_ERROR", "fields": { field: msg } }
 */
export class ApiError extends Error {
  status: number;
  code?: string;
  /** Field errors of a 422 response, keyed by the field name. */
  fields?: Record<string, string>;
  /** Seconds from a `Retry-After` header (429), when the browser can read it. */
  retryAfter?: number;
  body?: unknown;

  constructor(
    message: string,
    status: number,
    extra: {
      code?: string;
      fields?: Record<string, string>;
      retryAfter?: number;
      body?: unknown;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = extra.code;
    this.fields = extra.fields;
    this.retryAfter = extra.retryAfter;
    this.body = extra.body;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export const NETWORK_ERROR_CODE = "NETWORK_ERROR";
export const ORGANIZATION_PENDING_APPROVAL = "ORGANIZATION_PENDING_APPROVAL";
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

export function extractErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") {
    return typeof body === "string" && body ? body : undefined;
  }
  const b = body as Record<string, unknown>;
  if (typeof b.error === "string" && b.error) {
    // A 422 carries a generic "Validation failed"; prefer the first field message.
    if (b.fields && typeof b.fields === "object") {
      const first = Object.entries(b.fields as Record<string, unknown>)[0];
      if (first && typeof first[1] === "string") return `${first[0]}: ${first[1]}`;
    }
    return b.error;
  }
  if (typeof b.detail === "string") return b.detail;
  if (Array.isArray(b.detail) && b.detail.length > 0) {
    const first = b.detail[0] as { msg?: string; loc?: unknown[] };
    if (first?.msg) {
      const field = Array.isArray(first.loc)
        ? first.loc[first.loc.length - 1]
        : undefined;
      return field ? `${String(field)}: ${first.msg}` : first.msg;
    }
  }
  if (b.detail && typeof b.detail === "object") {
    const d = b.detail as Record<string, unknown>;
    if (typeof d.message === "string") return d.message;
  }
  if (typeof b.message === "string") return b.message;
  if (typeof b.error_message === "string") return b.error_message;
  return undefined;
}

export function extractErrorCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  if (typeof b.code === "string") return b.code;
  if (b.detail && typeof b.detail === "object" && !Array.isArray(b.detail)) {
    const code = (b.detail as Record<string, unknown>).code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

function extractFields(body: unknown): Record<string, string> | undefined {
  if (!body || typeof body !== "object") return undefined;
  const b = body as Record<string, unknown>;
  if (b.fields && typeof b.fields === "object") {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(b.fields as Record<string, unknown>)) {
      out[k] = String(v);
    }
    return out;
  }
  if (Array.isArray(b.detail)) {
    const out: Record<string, string> = {};
    for (const item of b.detail as Array<{ loc?: unknown[]; msg?: string }>) {
      const field = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : undefined;
      if (field !== undefined && item.msg) out[String(field)] = item.msg;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return undefined;
}

/** Seconds to wait, from a `Retry-After` header (delta-seconds or HTTP date). */
export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.round(seconds));
  const date = Date.parse(value);
  if (!Number.isNaN(date)) return Math.max(0, Math.round((date - Date.now()) / 1000));
  return undefined;
}

/** Build an ApiError from a failed Response (reads the body). */
export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  return new ApiError(
    extractErrorMessage(body) || response.statusText || "Request failed",
    response.status,
    {
      code: extractErrorCode(body),
      fields: extractFields(body),
      retryAfter: parseRetryAfter(response.headers.get("Retry-After")),
      body,
    },
  );
}

/* ------------------------------------------------------------- platform */

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/* ---------------------------------------------------- session / events */

export const AUTH_EVENTS = {
  /** Refresh failed: tokens were cleared. AuthProvider resets its state. */
  sessionExpired: "wetruck:session-expired",
  /** A business endpoint answered 403 ORGANIZATION_PENDING_APPROVAL. */
  organizationPending: "wetruck:organization-pending",
} as const;

/** Pages that must work without a session (no redirect to /sign-in from there). */
export const PUBLIC_AUTH_PATHS = [
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/resend-verification",
  "/onboarding/verify-email",
  "/onboarding/accept-invite",
];

export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

type Navigate = (path: string) => void;
let navigateHandler: Navigate | null = null;

/** AuthProvider registers router.replace here so redirects stay client-side. */
export function setAuthNavigationHandler(handler: Navigate | null): void {
  navigateHandler = handler;
}

function navigate(path: string): void {
  if (typeof window === "undefined") return;
  if (navigateHandler) navigateHandler(path);
  else window.location.href = path;
}

function emit(name: string, detail?: unknown): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/** Store tokens from a login / refresh / password-change response. */
export function storeAuthTokens(data: {
  access_token?: string | null;
  refresh_token?: string | null;
}): void {
  if (data.access_token) setAccessToken(data.access_token);
  // Browsers keep the refresh token in the HttpOnly cookie only. Native apps
  // can't rely on cookies and send it in the body of /auth/refresh.
  if (data.refresh_token && isNativePlatform()) {
    setStoredRefreshToken(data.refresh_token);
  }
}

function endSession(): void {
  clearAuthStorage();
  emit(AUTH_EVENTS.sessionExpired);
  if (typeof window !== "undefined" && !isPublicAuthPath(window.location.pathname)) {
    navigate("/sign-in");
  }
}

let lastPendingNotice = 0;

function handleOrganizationPending(): void {
  emit(AUTH_EVENTS.organizationPending);
  const now = Date.now();
  if (now - lastPendingNotice > 5000) {
    lastPendingNotice = now;
    toast.warning(i18n.t("onboarding:pending_toast.title"), {
      description: i18n.t("onboarding:pending_toast.description"),
    });
  }
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/onboarding")) {
    navigate("/onboarding");
  }
}

/* --------------------------------------------------------------- refresh */

let refreshPromise: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const native = isNativePlatform();
  const init: RequestInit = {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Accept-Language": i18n.language || "en",
    },
  };

  if (native) {
    // Native apps don't get the HttpOnly cookie: send the stored (rotating) token.
    const stored = getStoredRefreshToken();
    if (!stored) return false;
    init.headers = { ...(init.headers as Record<string, string>), "Content-Type": "application/json" };
    init.body = JSON.stringify({ refresh_token: stored });
  }

  try {
    const response = await fetch(`${API_URL}/auth/refresh`, init);
    if (!response.ok) return false;
    const data = (await response.json().catch(() => null)) as {
      access_token?: string;
      refresh_token?: string;
    } | null;
    if (!data?.access_token) return false;
    setAccessToken(data.access_token);
    // The refresh token rotates on every use; reusing the old one ends the session.
    if (native && data.refresh_token) setStoredRefreshToken(data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

/**
 * Refresh the access token. Concurrent callers share one in-flight request,
 * because refresh tokens rotate and a second parallel refresh would reuse the
 * old token (which the backend treats as theft and revokes the session).
 */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

/* -------------------------------------------------------------- authFetch */

export type AuthFetchInit = RequestInit & {
  /** Don't refresh/retry on 401 and don't log out (login, refresh, public endpoints). */
  skipAuthRefresh?: boolean;
  /** Don't run the global ORGANIZATION_PENDING_APPROVAL handling. */
  skipOnboardingRedirect?: boolean;
};

const NO_REFRESH_ENDPOINTS = ["/auth/login", "/auth/refresh", "/auth/logout"];

function resolveUrl(input: string): string {
  if (/^https?:\/\//i.test(input)) return input;
  return `${API_URL}${input.startsWith("/") ? input : `/${input}`}`;
}

function buildHeaders(init: RequestInit, token: string | null): Headers {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept-Language")) {
    headers.set("Accept-Language", i18n.language || "en");
  }
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

/**
 * fetch() for the backend API.
 *
 *   - `input`: an endpoint path ("/ship/list") resolved against API_URL, or an absolute URL.
 *   - adds `Authorization: Bearer <token>`, `Accept-Language`, `credentials: "include"`,
 *     and `Content-Type: application/json` when the body is a string.
 *   - on 401: one shared refresh (cookie on web, stored refresh token on native), then
 *     retries the request once; if that fails, clears the session and goes to /sign-in.
 *   - on 403 `ORGANIZATION_PENDING_APPROVAL`: toast + redirect to /onboarding.
 *
 * Returns the raw Response (callers keep their own parsing). Network failures reject
 * with an ApiError(status 0, code NETWORK_ERROR).
 */
export async function authFetch(
  input: string,
  init: AuthFetchInit = {},
): Promise<Response> {
  const { skipAuthRefresh, skipOnboardingRedirect, ...requestInit } = init;
  const url = resolveUrl(input);
  const path = url.startsWith(API_URL) ? url.slice(API_URL.length).split("?")[0] : url;
  const canRefresh =
    !skipAuthRefresh && !NO_REFRESH_ENDPOINTS.some((p) => path.startsWith(p));

  const send = async (): Promise<{ response: Response; token: string | null }> => {
    const token = getAuthToken();
    try {
      const response = await fetch(url, {
        ...requestInit,
        headers: buildHeaders(requestInit, token),
        credentials: "include",
      });
      return { response, token };
    } catch (err) {
      if ((err as { name?: string } | null)?.name === "AbortError") throw err;
      throw new ApiError(
        i18n.t("auth:errors.network_error"),
        0,
        { code: NETWORK_ERROR_CODE },
      );
    }
  };

  let { response, token: usedToken } = await send();

  if (response.status === 401 && canRefresh) {
    // Another request may already have refreshed while this one was in flight.
    const current = getAuthToken();
    const refreshed =
      (current !== null && current !== usedToken) || (await refreshAccessToken());
    if (refreshed) {
      ({ response, token: usedToken } = await send());
    }
    if (response.status === 401) {
      endSession();
    }
  }

  if (
    response.status === 403 &&
    !skipOnboardingRedirect &&
    !path.startsWith("/onboarding") &&
    !path.startsWith("/auth/")
  ) {
    const code = extractErrorCode(await response.clone().json().catch(() => null));
    if (code === ORGANIZATION_PENDING_APPROVAL) handleOrganizationPending();
  }

  return response;
}

/**
 * JSON helper on top of authFetch that throws ApiError on non-2xx.
 * Returns `undefined` for 204 / empty bodies.
 */
export async function apiFetchJson<T>(
  endpoint: string,
  init: AuthFetchInit = {},
): Promise<T> {
  const response = await authFetch(endpoint, init);
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

/* ------------------------------------------------- legacy request() API */

export type ApiResponse<T> = {
  data?: T;
  error?: string;
  /** Backend error code (e.g. EMAIL_NOT_VERIFIED, ORGANIZATION_PENDING_APPROVAL). */
  code?: string;
  fields?: Record<string, string>;
  retryAfter?: number;
  status: number;
};

/** Non-throwing wrapper kept for existing callers: `{ data } | { error, code, status }`. */
export async function request<T>(
  endpoint: string,
  options: AuthFetchInit = {},
): Promise<ApiResponse<T>> {
  try {
    const response = await authFetch(endpoint, options);
    if (!response.ok) throw await toApiError(response);
    const text = response.status === 204 ? "" : await response.text();
    let data: T | undefined;
    if (text) {
      try {
        data = JSON.parse(text) as T;
      } catch {
        data = text as unknown as T;
      }
    }
    return { data, status: response.status };
  } catch (err) {
    if (err instanceof ApiError) {
      return {
        error: err.message,
        code: err.code,
        fields: err.fields,
        retryAfter: err.retryAfter,
        status: err.status,
      };
    }
    return {
      error: i18n.t("auth:errors.network_error"),
      code: NETWORK_ERROR_CODE,
      status: 0,
    };
  }
}

/* ------------------------------------------------------------- logout */

/** Revoke the session on the backend (`all` = every device) and clear local tokens. */
export async function logoutRequest(all = false): Promise<void> {
  try {
    await authFetch(`/auth/logout${all ? "?all=true" : ""}`, {
      method: "POST",
      skipAuthRefresh: true,
    });
  } catch {
    // Clear local data even if the backend is unreachable.
  } finally {
    clearAuthStorage();
  }
}
