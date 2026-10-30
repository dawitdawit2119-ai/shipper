"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ClaimStatus,
  IncidentSeverity,
  IncidentStatus,
} from "../../server/types/claims.types";

const pill = "text-[10px] uppercase tracking-wide font-semibold";

const incidentStatusClass: Record<IncidentStatus, string> = {
  open: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800",
  investigating: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-800",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800",
  closed: "bg-muted text-muted-foreground border-border",
};

const severityClass: Record<IncidentSeverity, string> = {
  low: "bg-muted text-muted-foreground border-border",
  medium: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-800",
  high: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:border-orange-800",
  critical: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/40 dark:text-red-200 dark:border-red-800",
};

const claimStatusClass: Record<ClaimStatus, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  submitted: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-800",
  under_review: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-200 dark:border-indigo-800",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-800",
  rejected: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/40 dark:text-red-200 dark:border-red-800",
  settled: "bg-primary/10 text-primary border-primary/20",
};

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  const { t } = useTranslation("claims");
  return (
    <Badge variant="outline" className={cn(pill, incidentStatusClass[status])}>
      {t(`incident_status.${status}`)}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: IncidentSeverity }) {
  const { t } = useTranslation("claims");
  return (
    <Badge variant="outline" className={cn(pill, severityClass[severity])}>
      {t(`severity.${severity}`)}
    </Badge>
  );
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const { t } = useTranslation("claims");
  return (
    <Badge variant="outline" className={cn(pill, claimStatusClass[status])}>
      {t(`claim_status.${status}`)}
    </Badge>
  );
}
