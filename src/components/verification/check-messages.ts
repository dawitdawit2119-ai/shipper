import type { TFunction } from "i18next";
import type { VerificationCheck } from "./types";

/**
 * Translations live in the `organization` namespace (`organization:verification.*`) and are shared
 * by the organization and shipment document screens (all namespaces are bundled).
 */
export const VERIFICATION_NS = "organization";

/** Translated message for a check: by `code` + `status`, falling back to the API's English message. */
export function checkMessage(t: TFunction, check: VerificationCheck): string {
  return t(`${VERIFICATION_NS}:verification.checks.${check.code}.${check.status}`, {
    defaultValue: check.message || check.code.replace(/_/g, " "),
  });
}

/** Detail keys whose list values are worth showing next to the message (e.g. missing containers). */
const DETAIL_LIST_KEYS = ["missing", "extra", "invalid", "duplicates"] as const;

/** Extra lines such as "Missing: MSKU1234565, TGHU8765435" built from `details`. */
export function checkDetailLines(t: TFunction, check: VerificationCheck): string[] {
  const details = check.details;
  if (!details || typeof details !== "object") return [];
  const lines: string[] = [];
  for (const key of DETAIL_LIST_KEYS) {
    const value = (details as Record<string, unknown>)[key];
    if (Array.isArray(value) && value.length > 0) {
      lines.push(
        `${t(`${VERIFICATION_NS}:verification.detail.${key}`)}: ${value.map(String).join(", ")}`,
      );
    }
  }
  return lines;
}
