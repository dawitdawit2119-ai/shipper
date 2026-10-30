import { useState, useCallback, useRef, useEffect } from "react";
import { captchaService, CaptchaData } from "@/services/captchaService";

interface UseCaptchaReturn {
  captchaData: CaptchaData | null;
  isLoading: boolean;
  error: string;
  isVerified: boolean;
  fetchCaptcha: () => Promise<void>;
  verifyCaptcha: (solution: string) => Promise<boolean>;
  resetCaptcha: () => void;
  cleanup: () => void;
}

export const useCaptcha = (): UseCaptchaReturn => {
  const [captchaData, setCaptchaData] = useState<CaptchaData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [isVerified, setIsVerified] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchCaptcha = useCallback(async () => {
    // Cancel any ongoing request
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");

    try {
      const data = await captchaService.getCaptcha(controller.signal);
      if (controller.signal.aborted) {
        URL.revokeObjectURL(data.imageUrl);
        return;
      }
      setCaptchaData(data);
      setIsVerified(false);
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      setError((err as Error)?.message || "");
    } finally {
      if (abortControllerRef.current === controller) setIsLoading(false);
    }
  }, []);

  const verifyCaptcha = useCallback(
    async (solution: string) => {
      if (!captchaData?.captchaId) return false;

      setIsLoading(true);
      setError("");

      try {
        await captchaService.verifyCaptcha(captchaData.captchaId, solution);
        setIsVerified(true);
        return true;
      } catch (err: unknown) {
        setError((err as Error).message);
        // A captcha is single-use: get a new one after a failure.
        setTimeout(fetchCaptcha, 1500);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [captchaData, fetchCaptcha],
  );

  const resetCaptcha = useCallback(() => {
    setCaptchaData(null);
    setIsVerified(false);
    setError("");
    fetchCaptcha();
  }, [fetchCaptcha]);

  const cleanup = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  // Revoke the previous blob URL whenever the captcha changes / on unmount
  useEffect(() => {
    return () => {
      if (captchaData?.imageUrl) URL.revokeObjectURL(captchaData.imageUrl);
    };
  }, [captchaData]);

  return {
    captchaData,
    isLoading,
    error,
    isVerified,
    fetchCaptcha,
    verifyCaptcha,
    resetCaptcha,
    cleanup,
  };
};
