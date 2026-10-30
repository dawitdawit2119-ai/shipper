"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FilePlus2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, ListSkeleton } from "@/app/modules/dashboard/ui/components/state-blocks";
import { formatDateTime, shipmentHref } from "@/app/modules/dashboard/ui/lib/display";
import { ApiError } from "@/app/modules/dashboard/server/api/api-fetch";
import { useIncident } from "../../server/hooks/use-incidents";
import { useClaims } from "../../server/hooks/use-claims";
import { IncidentStatusBadge, SeverityBadge } from "../components/claim-badges";
import { IncidentAttachments } from "../components/incident-attachments";
import { ClaimCard } from "../components/claim-card";
import { ClaimForm } from "../components/claim-form";

export function IncidentDetailView({ incidentId }: { incidentId: number }) {
  const { t } = useTranslation(["claims", "common"]);
  const { data: incident, isLoading, isError, error, refetch } = useIncident(incidentId);
  const claims = useClaims({ incident_id: incidentId, per_page: 50 });
  const [creating, setCreating] = useState(false);

  const back = (
    <Button variant="ghost" size="sm" asChild className="-ml-2">
      <Link href="/dashboard/claims" className="gap-1">
        <ArrowLeft className="h-4 w-4" />
        {t("claims:incident.back")}
      </Link>
    </Button>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-40 rounded-lg" />
        <ListSkeleton rows={2} />
      </div>
    );
  }
  if (isError || !incident) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-4">
        {back}
        <ErrorState
          message={notFound ? t("claims:incident.not_found") : error instanceof Error ? error.message : undefined}
          onRetry={notFound ? undefined : () => refetch()}
        />
      </div>
    );
  }

  const closed = incident.status === "closed";
  const claimList = claims.data?.items ?? [];
  const hasOpenClaim = claimList.some((c) => c.status !== "rejected");

  return (
    <div className="space-y-4">
      {back}

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="text-lg break-words">
                {incident.title || t(`claims:incident_type.${incident.type}`)}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                {t("claims:incident.number", { id: incident.id })} ·{" "}
                <Link href={shipmentHref(incident.ship_id)} className="text-primary hover:underline">
                  {t("claims:incident.shipment", { id: incident.ship_id })}
                </Link>
                {incident.ship_item_id !== null && <> · {t("claims:incident.item", { id: incident.ship_item_id })}</>}
              </p>
            </div>
            <div className="flex gap-1.5">
              <SeverityBadge severity={incident.severity} />
              <IncidentStatusBadge status={incident.status} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">{t("claims:fields.type")}</dt>
              <dd className="font-medium">{t(`claims:incident_type.${incident.type}`)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t("claims:fields.occurred_at")}</dt>
              <dd className="font-medium">{formatDateTime(incident.occurred_at)}</dd>
            </div>
            {incident.location_description && (
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">{t("claims:fields.location")}</dt>
                <dd className="font-medium flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {incident.location_description}
                </dd>
              </div>
            )}
            {incident.container_id !== null && (
              <div>
                <dt className="text-muted-foreground">{t("claims:fields.container")}</dt>
                <dd className="font-medium">#{incident.container_id}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">{t("claims:incident.reported_by")}</dt>
              <dd className="font-medium">
                {t(`claims:roles.${incident.reported_by_role}`, { defaultValue: incident.reported_by_role })}
              </dd>
            </div>
          </dl>
          {incident.description && (
            <p className="text-sm whitespace-pre-wrap break-words border-t pt-3">{incident.description}</p>
          )}
          {incident.resolution_note && (
            <div className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <p className="font-medium mb-0.5">{t("claims:incident.resolution")}</p>
              <p className="whitespace-pre-wrap">{incident.resolution_note}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            {t("claims:attachments.title")} ({incident.attachment_count})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <IncidentAttachments incidentId={incident.id} canUpload={!closed} />
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">{t("claims:claim.title")}</CardTitle>
          {!creating && !hasOpenClaim && (
            <Button size="sm" className="gap-1.5" onClick={() => setCreating(true)}>
              <FilePlus2 className="h-4 w-4" />
              {t("claims:claim.create")}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {creating && (
            <div className="rounded-xl border border-primary/30 p-4">
              <ClaimForm incident={incident} onCancel={() => setCreating(false)} onDone={() => setCreating(false)} />
            </div>
          )}
          {claims.isLoading ? (
            <ListSkeleton rows={1} />
          ) : claims.isError ? (
            <ErrorState
              message={claims.error instanceof Error ? claims.error.message : undefined}
              onRetry={() => claims.refetch()}
            />
          ) : claimList.length === 0 && !creating ? (
            <p className="text-xs text-muted-foreground">{t("claims:claim.none_for_incident")}</p>
          ) : (
            claimList.map((c) => <ClaimCard key={c.id} claim={c} incident={incident} />)
          )}
        </CardContent>
      </Card>
    </div>
  );
}
