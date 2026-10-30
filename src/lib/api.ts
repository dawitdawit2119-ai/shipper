// src/lib/api.ts
import { API_URL } from "@/lib/api-client";

/** Origin of the backend, without `/api/v1`. */
export const API_BASE_URL = API_URL.replace(/\/api\/v1$/, "");

export const API_ENDPOINTS = {
  CAPTCHA: `${API_URL}/auth/captcha`,
  VERIFY_CAPTCHA: `${API_URL}/auth/verify-captcha`,
  LOGIN: `${API_URL}/auth/login`,
  REFRESH: `${API_URL}/auth/refresh`,
  LOGOUT: `${API_URL}/auth/logout`,
  PASSWORD_RESET_REQUEST: `${API_URL}/auth/password-reset/request`,
  PASSWORD_RESET_CONFIRM: `${API_URL}/auth/password-reset/confirm`,
  /** @deprecated use PASSWORD_RESET_REQUEST (the old path does not exist on the backend) */
  PASSWORD_RESET: `${API_URL}/auth/password-reset/request`,
};
