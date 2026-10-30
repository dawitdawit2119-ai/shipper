import i18n from "@/i18n";

/**
 * Single source of truth for the auth data kept in localStorage.
 *
 * Keys are spelled "wetruck_*". Older builds of api-client.ts used "wettruck_*"
 * (double t) for refresh/logout, so a refreshed token was never read back; those
 * legacy keys are only ever removed (see clearAuthStorage).
 */
export const AUTH_STORAGE_KEYS = {
  user: "wetruck_user",
  accessToken: "wetruck_access_token",
  refreshToken: "wetruck_refresh_token",
} as const;

const LEGACY_AUTH_STORAGE_KEYS = [
  "wettruck_user",
  "wettruck_access_token",
  "wettruck_refresh_token",
] as const;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Access token used for `Authorization: Bearer <token>`.
 * Falls back to a readable `access_token` cookie (the backend sets it HttpOnly,
 * so this only matters for non-HttpOnly setups).
 */
export function getAuthToken(): string | null {
  const store = storage();
  if (!store) return null;

  const fromStorage = store.getItem(AUTH_STORAGE_KEYS.accessToken);
  if (fromStorage) return fromStorage;

  const cookies = document.cookie.split(";");
  const tokenCookie = cookies.find((c) => c.trim().startsWith("access_token="));
  return tokenCookie ? (tokenCookie.split("=")[1]?.trim() ?? null) : null;
}

/** Refresh token stored for native (Capacitor) clients, which can't use the HttpOnly cookie. */
export function getStoredRefreshToken(): string | null {
  return storage()?.getItem(AUTH_STORAGE_KEYS.refreshToken) ?? null;
}

export function setAccessToken(token: string | null | undefined): void {
  const store = storage();
  if (!store) return;
  if (token) store.setItem(AUTH_STORAGE_KEYS.accessToken, token);
  else store.removeItem(AUTH_STORAGE_KEYS.accessToken);
}

export function setStoredRefreshToken(token: string | null | undefined): void {
  const store = storage();
  if (!store) return;
  if (token) store.setItem(AUTH_STORAGE_KEYS.refreshToken, token);
  else store.removeItem(AUTH_STORAGE_KEYS.refreshToken);
}

/** Remove every auth key, including the legacy "wettruck_*" spelling. */
export function clearAuthStorage(): void {
  const store = storage();
  if (!store) return;
  for (const key of Object.values(AUTH_STORAGE_KEYS)) store.removeItem(key);
  for (const key of LEGACY_AUTH_STORAGE_KEYS) store.removeItem(key);
}

/** Headers object with Authorization Bearer if token exists (for fetch). */
export function getAuthHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  const token = getAuthToken();
  return {
    "Accept-Language": i18n.language || "en",
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
