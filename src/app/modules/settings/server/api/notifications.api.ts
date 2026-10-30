import { apiFetch, type CudResponse } from "@/app/modules/dashboard/server/api/api-fetch";
import type {
  ContactPreference,
  ContactPreferenceUpdate,
  PhoneVerificationRequestResult,
  PreferenceScope,
  TelegramLinkCode,
} from "../types/settings.types";

const base = (scope: PreferenceScope) =>
  scope === "me" ? "/notifications/preferences/me" : "/notifications/preferences/organization";

function result<T>(res: CudResponse<T>): T {
  if (res.result === null || res.result === undefined) {
    throw new Error(res.error_message || "Empty response");
  }
  return res.result;
}

export type PreferenceUpdateResult = { preference: ContactPreference; message: string | null };

export const notificationsApi = {
  /** GET /notifications/preferences/{me|organization} */
  async getPreferences(scope: PreferenceScope): Promise<ContactPreference> {
    return result(await apiFetch<CudResponse<ContactPreference>>(base(scope)));
  },

  /**
   * PUT /notifications/preferences/{me|organization}. A changed phone comes back with
   * phone_verified=false; the backend tries to send the OTP right away (see the message).
   */
  async updatePreferences(
    scope: PreferenceScope,
    payload: ContactPreferenceUpdate,
  ): Promise<PreferenceUpdateResult> {
    const res = await apiFetch<CudResponse<ContactPreference>>(base(scope), {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return { preference: result(res), message: res.success_message ?? null };
  },

  /** POST .../phone/verification (429 OTP_RESEND_TOO_SOON / OTP_TOO_MANY_REQUESTS) */
  async requestPhoneCode(scope: PreferenceScope): Promise<PhoneVerificationRequestResult> {
    return result(
      await apiFetch<CudResponse<PhoneVerificationRequestResult>>(`${base(scope)}/phone/verification`, {
        method: "POST",
      }),
    );
  },

  /** POST .../phone/verification/confirm (OTP_INVALID / OTP_EXPIRED / OTP_LOCKED ...) */
  async confirmPhoneCode(scope: PreferenceScope, code: string): Promise<ContactPreference> {
    return result(
      await apiFetch<CudResponse<ContactPreference>>(`${base(scope)}/phone/verification/confirm`, {
        method: "POST",
        body: JSON.stringify({ code }),
      }),
    );
  },

  /** POST /notifications/telegram/link-code (links the current user) */
  async createTelegramLinkCode(): Promise<TelegramLinkCode> {
    return result(
      await apiFetch<CudResponse<TelegramLinkCode>>(`/notifications/telegram/link-code`, {
        method: "POST",
        body: JSON.stringify({}),
      }),
    );
  },

  /** DELETE /notifications/preferences/me/telegram */
  async unlinkTelegram(): Promise<ContactPreference> {
    return result(
      await apiFetch<CudResponse<ContactPreference>>(`/notifications/preferences/me/telegram`, {
        method: "DELETE",
      }),
    );
  },
};
