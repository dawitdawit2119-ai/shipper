import { API_ENDPOINTS } from "@/lib/api";
import i18n from "@/i18n";

export interface CaptchaData {
  captchaId: string;
  imageUrl: string;
  /** When this captcha was fetched (ms epoch). The backend keeps it for ~120 s. */
  fetchedAt: number;
}

export interface VerifyCaptchaResponse {
  success: boolean;
  message: string;
  detail?: string;
}

/** Captchas expire on the backend after 120 s; refresh a bit earlier. */
export const CAPTCHA_TTL_MS = 120_000;
export const CAPTCHA_REFRESH_MS = 100_000;

export const captchaService = {
  /** GET /auth/captcha: PNG body + `X-Captcha-Id` header. Each captcha is single-use. */
  async getCaptcha(signal?: AbortSignal): Promise<CaptchaData> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort);

    try {
      let response: Response;
      try {
        response = await fetch(API_ENDPOINTS.CAPTCHA, {
          method: "GET",
          headers: { "Accept-Language": i18n.language || "en" },
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
      } catch (fetchError) {
        if (signal?.aborted) throw fetchError;
        throw new Error(i18n.t("auth:errors.network_error"));
      }

      if (!response.ok) {
        throw new Error(i18n.t("auth:errors.captcha_load_failed"));
      }

      const captchaId =
        response.headers.get("X-Captcha-Id") ||
        response.headers.get("x-captcha-id");
      const imageBlob = await response.blob();

      if (!captchaId || imageBlob.size === 0) {
        // Missing id usually means CORS doesn't expose X-Captcha-Id.
        if (process.env.NODE_ENV === "development") {
          console.error("CAPTCHA: missing X-Captcha-Id header or empty image");
        }
        throw new Error(i18n.t("auth:errors.captcha_load_failed"));
      }

      return {
        captchaId,
        imageUrl: URL.createObjectURL(imageBlob),
        fetchedAt: Date.now(),
      };
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
    }
  },

  /**
   * POST /auth/verify-captcha. Note: this CONSUMES the captcha; forms that send
   * captcha_id/captcha_solution with their own request must not call it first.
   */
  async verifyCaptcha(
    captchaId: string,
    solution: string,
  ): Promise<VerifyCaptchaResponse> {
    const formData = new URLSearchParams();
    formData.append("captcha_id", captchaId);
    formData.append("captcha_solution", solution);

    let response: Response;
    try {
      response = await fetch(API_ENDPOINTS.VERIFY_CAPTCHA, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept-Language": i18n.language || "en",
        },
        credentials: "include",
        body: formData,
      });
    } catch {
      throw new Error(i18n.t("auth:errors.network_error"));
    }

    if (!response.ok) {
      throw new Error(i18n.t("auth:errors.captcha_incorrect"));
    }
    return response.json();
  },
};
