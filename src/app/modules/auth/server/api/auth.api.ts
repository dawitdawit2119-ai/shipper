import { apiFetchJson, storeAuthTokens } from "@/lib/api-client";
import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  MessageResponse,
  PasswordResetConfirmRequest,
  TokenResponse,
} from "../types/auth.types";

/** POST /auth/login. Throws ApiError (401 invalid credentials, 403 EMAIL_NOT_VERIFIED, 429 locked). */
export async function login(payload: LoginRequest): Promise<LoginResponse> {
  return apiFetchJson<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
    skipAuthRefresh: true,
  });
}

export async function getMe(): Promise<MeResponse> {
  return apiFetchJson<MeResponse>("/auth/me");
}

/** Always answers 200 with the same message, whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<MessageResponse> {
  return apiFetchJson<MessageResponse>("/auth/password-reset/request", {
    method: "POST",
    body: JSON.stringify({ email: email.trim() }),
    skipAuthRefresh: true,
  });
}

/** Code is 6 digits, valid 15 minutes, max 5 attempts; 400 "Invalid or expired code". */
export async function confirmPasswordReset(
  payload: PasswordResetConfirmRequest,
): Promise<MessageResponse> {
  return apiFetchJson<MessageResponse>("/auth/password-reset/confirm", {
    method: "POST",
    body: JSON.stringify({
      email: payload.email.trim(),
      code: payload.code.trim(),
      new_password: payload.new_password,
    }),
    skipAuthRefresh: true,
  });
}

/**
 * Change the password while signed in. The backend revokes every other session
 * and returns fresh tokens, which are stored here.
 */
export async function changePassword(
  payload: ChangePasswordRequest,
): Promise<TokenResponse> {
  const data = await apiFetchJson<TokenResponse>("/auth/password-reset", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data) storeAuthTokens(data);
  return data;
}
