"use client";

import React, { useState, useEffect, useRef } from "react";
import { useCaptcha } from "@/hooks/useCaptcha";
import { CAPTCHA_REFRESH_MS } from "@/services/captchaService";
import { RefreshCw, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface CaptchaComponentProps {
  /**
   * Called with the current captcha id and typed solution. In `deferVerification`
   * mode it is also called with an empty solution whenever a new captcha loads,
   * so the parent never submits a stale (already used / expired) captcha id.
   */
  onCaptchaVerified?: (captchaId: string, solution: string) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
  showRefreshButton?: boolean;
  /**
   * The parent sends captcha_id + captcha_solution with its own request (login,
   * sign-up, ...). Captchas are single-use, so this is the normal mode; without it
   * the component calls /auth/verify-captcha, which consumes the captcha.
   */
  deferVerification?: boolean;
  /** Receives a function that loads a fresh captcha (call it after every failed submit). */
  onRefreshReady?: (refreshFn: () => void) => void;
  /** Load a new captcha after this many ms (backend TTL is 120 s). 0 disables. */
  autoRefreshMs?: number;
}

const CaptchaComponent: React.FC<CaptchaComponentProps> = ({
  onCaptchaVerified,
  onError,
  disabled = false,
  showRefreshButton = true,
  deferVerification = false,
  onRefreshReady,
  autoRefreshMs = CAPTCHA_REFRESH_MS,
}) => {
  const { t } = useTranslation("auth");
  const inputRef = useRef<HTMLInputElement>(null);
  // Input is tied to the captcha it was typed for, so it clears on every new captcha.
  const [input, setInput] = useState<{ id: string | null; value: string }>({
    id: null,
    value: "",
  });

  const {
    captchaData,
    isLoading,
    error: hookError,
    isVerified,
    fetchCaptcha,
    verifyCaptcha,
    cleanup,
  } = useCaptcha();

  const currentId = captchaData?.captchaId ?? null;
  const userInput = input.id === currentId ? input.value : "";

  const callbacksRef = useRef({ onCaptchaVerified, onError });
  useEffect(() => {
    callbacksRef.current = { onCaptchaVerified, onError };
  }, [onCaptchaVerified, onError]);

  // Initial fetch
  useEffect(() => {
    fetchCaptcha();
    return () => cleanup();
  }, [fetchCaptcha, cleanup]);

  // New captcha loaded: tell the parent (empty solution) and schedule the auto-refresh
  useEffect(() => {
    if (!captchaData) return;
    if (deferVerification) {
      callbacksRef.current.onCaptchaVerified?.(captchaData.captchaId, "");
    }
    if (!autoRefreshMs) return;
    const timer = setTimeout(() => {
      if (!isVerified) fetchCaptcha();
    }, autoRefreshMs);
    return () => clearTimeout(timer);
  }, [captchaData, deferVerification, autoRefreshMs, isVerified, fetchCaptcha]);

  // Expose refresh function to parent
  useEffect(() => {
    onRefreshReady?.(() => {
      fetchCaptcha();
    });
  }, [fetchCaptcha, onRefreshReady]);

  // Report errors
  useEffect(() => {
    if (hookError) callbacksRef.current.onError?.(hookError);
  }, [hookError]);

  // Verification success (non-deferred mode)
  useEffect(() => {
    if (isVerified && captchaData) {
      callbacksRef.current.onCaptchaVerified?.(captchaData.captchaId, input.value);
    }
    // Only when verification state flips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVerified]);

  const handleVerify = async () => {
    if (!userInput.trim() || !captchaData) return;
    if (deferVerification) {
      onCaptchaVerified?.(captchaData.captchaId, userInput);
      return;
    }
    await verifyCaptcha(userInput);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    setInput({ id: currentId, value });
    if (deferVerification && captchaData) {
      onCaptchaVerified?.(captchaData.captchaId, value);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !deferVerification && !disabled && !isVerified) {
      e.preventDefault();
      handleVerify();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor="captcha-input"
          className="text-xs font-semibold uppercase tracking-wider text-gray-500"
        >
          {t("captcha.label")}
        </label>
        {showRefreshButton && (
          <button
            type="button"
            onClick={() => fetchCaptcha()}
            disabled={isLoading || disabled}
            className="p-1.5 border border-gray-200 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={t("captcha.refresh")}
            title={t("captcha.refresh")}
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 text-gray-600 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-gray-600" />
            )}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 relative border border-gray-200 rounded-md overflow-hidden bg-gray-50 flex items-center justify-center min-h-[60px]">
          {captchaData?.imageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={captchaData.imageUrl}
              alt={t("captcha.image_alt")}
              className="max-h-[60px] w-auto"
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-4">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              ) : (
                <span className="text-xs text-gray-400">
                  {t("sign_in.loading")}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div>
        <input
          ref={inputRef}
          id="captcha-input"
          type="text"
          value={userInput}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || isVerified || isLoading || !captchaData}
          placeholder={t("captcha.placeholder")}
          className="w-full h-11 border border-gray-200 rounded-md px-3 focus-visible:ring-primary focus-visible:ring-offset-0 uppercase text-sm"
          aria-label={t("captcha.input_label")}
          maxLength={6}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
      </div>

      {hookError && (
        <div className="text-xs text-red-600 mt-1" role="alert">
          {hookError}
        </div>
      )}
    </div>
  );
};

export default CaptchaComponent;
