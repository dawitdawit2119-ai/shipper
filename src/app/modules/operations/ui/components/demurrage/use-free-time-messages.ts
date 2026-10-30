"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { Messages } from "./free-time-form";

export function useFreeTimeMessages(): Messages {
  const { t, i18n } = useTranslation(["operations"]);
  return useMemo(
    () => ({
      required: t("operations:validation.required"),
      wholeNumber: t("operations:validation.whole_number"),
      maxDays: t("operations:validation.max_days"),
      amount: t("operations:validation.amount"),
      currency: t("operations:validation.currency"),
      toDayRequired: t("operations:validation.to_day_required"),
      toDayOrder: t("operations:validation.to_day_order"),
      dateOrderGateOut: t("operations:validation.gate_out_before_discharge"),
      dateOrderReturn: t("operations:validation.return_before_gate_out"),
    }),
    // re-translate when the language changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n.language],
  );
}
