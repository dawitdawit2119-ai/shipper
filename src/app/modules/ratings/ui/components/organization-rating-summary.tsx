"use client";

import { useTranslation } from "react-i18next";
import { BadgeCheck, ShieldQuestion } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { humanize } from "@/app/modules/dashboard/ui/lib/display";
import { ErrorState } from "@/app/modules/dashboard/ui/components/state-blocks";
import { useOrganizationRatingSummary } from "../../server/hooks/use-ratings";
import type { Verification } from "../../server/types/ratings.types";
import { StarDisplay } from "./stars";
import { tagLabel } from "./tag-label";

export function VerifiedBadge({ verification, className }: { verification: Verification; className?: string }) {
  const { t } = useTranslation("dashboard");
  if (verification.verified) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
          className,
        )}
      >
        <BadgeCheck className="h-3.5 w-3.5" />
        {t("ratings.verified")}
      </span>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground",
            className,
          )}
          tabIndex={0}
        >
          <ShieldQuestion className="h-3.5 w-3.5" />
          {t("ratings.not_verified")}
        </span>
      </TooltipTrigger>
      {verification.missing.length > 0 && (
        <TooltipContent>
          {t("ratings.missing_docs", {
            docs: verification.missing.map((d) => t(`ratings.docs.${d}`, { defaultValue: humanize(d) })).join(", "),
          })}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

/** Compact "★ 4.6 (23) · Verified" line for embedding next to a transporter name. */
export function OrganizationRatingBadge({ organizationId }: { organizationId: number }) {
  const { t } = useTranslation("dashboard");
  const { data, isLoading } = useOrganizationRatingSummary(organizationId);
  if (isLoading) return <Skeleton className="h-4 w-28" />;
  if (!data) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-xs">
      <StarDisplay value={data.average} />
      <span className="font-medium tabular-nums">{data.average?.toFixed(1) ?? "—"}</span>
      <span className="text-muted-foreground">({t("ratings.count", { count: data.count })})</span>
      <VerifiedBadge verification={data.verification} />
    </span>
  );
}

export function OrganizationRatingSummaryCard({
  organizationId,
  title,
}: {
  organizationId: number;
  title?: string;
}) {
  const { t } = useTranslation("dashboard");
  const { data, isLoading, isError, error, refetch } = useOrganizationRatingSummary(organizationId);

  return (
    <Card className="border-border/60 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title ?? t("ratings.summary_title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-28 w-full" />
        ) : isError || !data ? (
          <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold truncate">{data.name ?? `#${data.organization_id}`}</span>
                <VerifiedBadge verification={data.verification} />
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold tabular-nums">{data.average?.toFixed(1) ?? "—"}</span>
                <div className="pb-1">
                  <StarDisplay value={data.average} size="md" />
                  <p className="text-[11px] text-muted-foreground">{t("ratings.count", { count: data.count })}</p>
                </div>
              </div>
              {!data.verification.verified && data.verification.missing.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  {t("ratings.missing_docs", {
                    docs: data.verification.missing
                      .map((d) => t(`ratings.docs.${d}`, { defaultValue: humanize(d) }))
                      .join(", "),
                  })}
                </p>
              )}
            </div>
            <div className="space-y-1">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = data.star_counts[String(s)] ?? 0;
                const pct = data.count ? Math.round((n / data.count) * 100) : 0;
                return (
                  <div key={s} className="flex items-center gap-2 text-[11px]">
                    <span className="w-3 tabular-nums">{s}</span>
                    <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden" aria-hidden>
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 text-right tabular-nums text-muted-foreground">{n}</span>
                  </div>
                );
              })}
            </div>
            {Object.keys(data.tag_counts).length > 0 && (
              <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                {Object.entries(data.tag_counts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([tag, n]) => (
                    <span key={tag} className="rounded-full border px-2 py-0.5 text-[11px]">
                      {tagLabel(t, tag)} · {n}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
