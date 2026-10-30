"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ChevronRight, Loader2, Pencil, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatMoney } from "@/app/modules/dashboard/ui/lib/display";
import { useSubmitClaim } from "../../server/hooks/use-claims";
import type { Claim, ClaimStatus, Incident } from "../../server/types/claims.types";
import { ClaimStatusBadge } from "./claim-badges";
import { ClaimForm } from "./claim-form";

const STEPS: ClaimStatus[] = ["draft", "submitted", "under_review", "approved", "settled"];

function ClaimProgress({ status }: { status: ClaimStatus }) {
  const { t } = useTranslation("claims");
  const rejected = status === "rejected";
  const idx = rejected ? 2 : STEPS.indexOf(status);
  return (
    <ol className="flex items-center gap-1" aria-label={t("claim.progress")}>
      {STEPS.map((s, i) => (
        <li
          key={s}
          title={t(`claim_status.${s}`)}
          className={`h-1.5 flex-1 rounded-full ${
            i <= idx ? (rejected && i === idx ? "bg-destructive" : "bg-primary") : "bg-muted"
          }`}
        />
      ))}
    </ol>
  );
}

export function ClaimCard({
  claim,
  incident,
  showIncidentLink,
}: {
  claim: Claim;
  /** Needed to edit a draft. */
  incident?: Incident;
  showIncidentLink?: boolean;
}) {
  const { t } = useTranslation("claims");
  const [editing, setEditing] = useState(false);
  const submit = useSubmitClaim();
  const isDraft = claim.status === "draft";

  if (editing && incident) {
    return (
      <div className="rounded-xl border border-primary/30 p-4">
        <p className="text-sm font-medium mb-3">
          {t("claim.edit_title", { number: claim.claim_number })}
        </p>
        <ClaimForm incident={incident} claim={claim} onCancel={() => setEditing(false)} onDone={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/60 bg-background p-4 space-y-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{claim.claim_number}</p>
          <p className="text-xs text-muted-foreground">
            {t(`claim_type.${claim.claim_type}`)} · {t(`against.${claim.against_party}`)}
          </p>
        </div>
        <ClaimStatusBadge status={claim.status} />
      </div>

      <ClaimProgress status={claim.status} />

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">{t("claim.claimed")}</dt>
        <dd className="text-right font-medium tabular-nums">{formatMoney(claim.claimed_amount, claim.currency)}</dd>
        {claim.approved_amount !== null && (
          <>
            <dt className="text-muted-foreground">{t("claim.approved")}</dt>
            <dd className="text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatMoney(claim.approved_amount, claim.currency)}
            </dd>
          </>
        )}
        {claim.submitted_at && (
          <>
            <dt className="text-muted-foreground">{t("claim.submitted_at")}</dt>
            <dd className="text-right">{formatDateTime(claim.submitted_at)}</dd>
          </>
        )}
        {claim.decided_at && (
          <>
            <dt className="text-muted-foreground">{t("claim.decided_at")}</dt>
            <dd className="text-right">{formatDateTime(claim.decided_at)}</dd>
          </>
        )}
        {claim.settled_at && (
          <>
            <dt className="text-muted-foreground">{t("claim.settled_at")}</dt>
            <dd className="text-right">{formatDateTime(claim.settled_at)}</dd>
          </>
        )}
        {claim.settlement_reference && (
          <>
            <dt className="text-muted-foreground">{t("claim.settlement_reference")}</dt>
            <dd className="text-right break-all">{claim.settlement_reference}</dd>
          </>
        )}
      </dl>

      {claim.description && <p className="text-xs whitespace-pre-wrap break-words">{claim.description}</p>}

      {claim.decision_note && (
        <div
          className={`rounded-md px-3 py-2 text-xs ${
            claim.status === "rejected"
              ? "bg-destructive/10 text-destructive"
              : "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
          }`}
        >
          <p className="font-medium mb-0.5">{t("claim.decision_note")}</p>
          <p className="whitespace-pre-wrap break-words">{claim.decision_note}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 justify-end">
        {showIncidentLink && (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/dashboard/claims?incident=${claim.incident_id}`} className="gap-1">
              {t("claim.view_incident")}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
        {isDraft && incident && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditing(true)}>
            <Pencil className="h-3.5 w-3.5" />
            {t("claim.edit")}
          </Button>
        )}
        {isDraft && (
          <Button
            size="sm"
            className="gap-1.5"
            disabled={submit.isPending}
            onClick={() =>
              submit.mutate(claim.id, {
                onSuccess: () => toast.success(t("claim.submitted_toast")),
                onError: (e) => toast.error(e.message),
              })
            }
          >
            {submit.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            {t("claim.submit")}
          </Button>
        )}
      </div>
    </div>
  );
}
