"use client";

import { useTranslation } from "react-i18next";
import { CheckCircle2, Loader2, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { VERIFICATION_NS } from "./check-messages";
import { useVerificationResult } from "./use-verification";
import { VerificationIssues } from "./verification-issues";
import { VerificationStatusBadge } from "./verification-status-badge";
import {
  verificationDisplayState,
  verificationIssues,
  type VerificationSubjectType,
  type VerificationSummary,
} from "./types";

const RISK_CLASS: Record<string, string> = {
  low: "text-emerald-700 dark:text-emerald-300",
  medium: "text-amber-700 dark:text-amber-300",
  high: "text-destructive",
};

/**
 * Instant feedback shown right after an upload: status, risk and every failed / warning check,
 * with "fix and re-upload". Polls the uploader endpoint while checks have not run yet.
 */
export function VerificationResultPanel({
  subjectType,
  subjectId,
  initial,
  uploadKey,
  documentStatus,
  onFix,
  onDone,
  className,
}: {
  subjectType: VerificationSubjectType;
  subjectId: number;
  initial?: VerificationSummary | null;
  /** Changes on every (re-)upload of the same document. */
  uploadKey?: string | number;
  documentStatus?: string | null;
  onFix?: () => void;
  onDone: () => void;
  className?: string;
}) {
  const { t } = useTranslation([VERIFICATION_NS, "common"]);
  const { verification, ready, checking } = useVerificationResult({
    subjectType,
    subjectId,
    initial,
    uploadKey,
  });

  const issues = verificationIssues(verification);
  const hasFail = issues.some((c) => c.status === "fail");
  const checks = Array.isArray(verification?.checks) ? verification.checks : [];
  const counted = checks.filter((c) => c.status !== "skipped");
  const passed = counted.filter((c) => c.status === "pass").length;
  const state = verificationDisplayState(verification, documentStatus);
  const risk = verification?.risk_level ? String(verification.risk_level) : null;

  let hint: string;
  if (checking) hint = t(`${VERIFICATION_NS}:verification.checking`);
  else if (!ready) hint = t(`${VERIFICATION_NS}:verification.gave_up`);
  else if (hasFail) hint = t(`${VERIFICATION_NS}:verification.fail_hint`);
  else if (issues.length > 0) hint = t(`${VERIFICATION_NS}:verification.warn_hint`);
  else if (state === "auto_approved" || state === "approved")
    hint = t(`${VERIFICATION_NS}:verification.auto_approved_hint`);
  else hint = t(`${VERIFICATION_NS}:verification.pending_hint`);

  const HeaderIcon = checking
    ? Loader2
    : hasFail
      ? ShieldAlert
      : ready && issues.length === 0
        ? ShieldCheck
        : CheckCircle2;

  return (
    <div className={cn("space-y-4", className)} aria-live="polite">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            hasFail
              ? "bg-destructive/10 text-destructive"
              : issues.length > 0
                ? "bg-amber-500/10 text-amber-600"
                : "bg-primary/10 text-primary",
          )}
        >
          <HeaderIcon className={cn("h-5 w-5", checking && "animate-spin")} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold">{t(`${VERIFICATION_NS}:verification.uploaded`)}</p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <VerificationStatusBadge verification={verification} documentStatus={documentStatus} />
            {ready && risk && (
              <span className={cn("font-medium", RISK_CLASS[risk])}>
                {t(`${VERIFICATION_NS}:verification.risk.label`)}:{" "}
                {t(`${VERIFICATION_NS}:verification.risk.${risk}`, { defaultValue: risk })}
              </span>
            )}
            {ready && counted.length > 0 && (
              <span className="text-muted-foreground">
                {t(`${VERIFICATION_NS}:verification.passed_count`, {
                  passed,
                  total: counted.length,
                })}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
      </div>

      <VerificationIssues verification={verification} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onFix && issues.length > 0 && (
          <Button type="button" variant="outline" className="h-10" onClick={onFix}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {t(`${VERIFICATION_NS}:verification.fix_and_reupload`)}
          </Button>
        )}
        <Button type="button" className="h-10" onClick={onDone}>
          {t(`${VERIFICATION_NS}:verification.done`)}
        </Button>
      </div>
    </div>
  );
}
