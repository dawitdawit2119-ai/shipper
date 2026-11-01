"use client";

import { useTranslation } from "react-i18next";
import { BadgeCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { VERIFICATION_NS } from "./check-messages";
import {
  verificationDisplayState,
  type VerificationDisplayState,
  type VerificationSummary,
} from "./types";

const STATE_CLASS: Record<VerificationDisplayState, string> = {
  pending_review: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-0",
  auto_approved: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200 border-0",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-0",
  rejected: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200 border-0",
};

const STATE_ICON = {
  pending_review: Clock,
  auto_approved: BadgeCheck,
  approved: CheckCircle2,
  rejected: XCircle,
} as const;

/**
 * Review state of an uploaded document: pending review / auto-approved / approved / rejected.
 * Works without verification data (falls back to the document's own status).
 */
export function VerificationStatusBadge({
  verification,
  documentStatus,
  className,
}: {
  verification?: VerificationSummary | null;
  documentStatus?: string | null;
  className?: string;
}) {
  const { t } = useTranslation([VERIFICATION_NS]);
  const state = verificationDisplayState(verification, documentStatus);
  const Icon = STATE_ICON[state];
  return (
    <Badge className={cn("gap-1 font-semibold", STATE_CLASS[state], className)}>
      <Icon className="h-3 w-3" />
      {t(`${VERIFICATION_NS}:verification.status.${state}`)}
    </Badge>
  );
}
