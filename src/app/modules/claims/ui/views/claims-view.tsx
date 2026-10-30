"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileWarning, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState, ErrorState, ListSkeleton } from "@/app/modules/dashboard/ui/components/state-blocks";
import { useIncidents } from "../../server/hooks/use-incidents";
import { useClaims } from "../../server/hooks/use-claims";
import {
  CLAIM_STATUSES,
  INCIDENT_STATUSES,
  type ClaimStatus,
  type IncidentStatus,
} from "../../server/types/claims.types";
import { IncidentRow } from "../components/incident-row";
import { ClaimCard } from "../components/claim-card";
import { ReportIncidentButton } from "../components/report-incident-button";
import { IncidentDetailView } from "./incident-detail-view";

const ALL = "all";
const PER_PAGE = 20;

function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  const { t } = useTranslation("common");
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {t("buttons.previous")}
      </Button>
      <span className="text-xs text-muted-foreground tabular-nums">
        {page} / {pages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        {t("buttons.next")}
      </Button>
    </div>
  );
}

export function ClaimsView({ incidentId }: { incidentId?: number | null }) {
  if (incidentId) return <IncidentDetailView incidentId={incidentId} />;
  return <ClaimsHome />;
}

function ClaimsHome() {
  const { t } = useTranslation(["claims", "common"]);
  const [incidentStatus, setIncidentStatus] = useState<IncidentStatus | typeof ALL>(ALL);
  const [claimStatus, setClaimStatus] = useState<ClaimStatus | typeof ALL>(ALL);
  const [incidentPage, setIncidentPage] = useState(1);
  const [claimPage, setClaimPage] = useState(1);
  const [tab, setTab] = useState("incidents");

  const incidents = useIncidents({
    page: incidentPage,
    per_page: PER_PAGE,
    status: incidentStatus === ALL ? undefined : incidentStatus,
  });
  const claims = useClaims(
    { page: claimPage, per_page: PER_PAGE, status: claimStatus === ALL ? undefined : claimStatus },
    tab === "claims",
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("claims:title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("claims:subtitle")}</p>
        </div>
        <ReportIncidentButton variant="default" size="default" className="self-start" openAfterReport />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="incidents" className="flex-1 sm:flex-none">
            {t("claims:tabs.incidents")}
            {incidents.data ? ` (${incidents.data.total})` : ""}
          </TabsTrigger>
          <TabsTrigger value="claims" className="flex-1 sm:flex-none">
            {t("claims:tabs.claims")}
            {claims.data ? ` (${claims.data.total})` : ""}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="incidents" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Select
              value={incidentStatus}
              onValueChange={(v) => {
                setIncidentStatus(v as IncidentStatus | typeof ALL);
                setIncidentPage(1);
              }}
            >
              <SelectTrigger className="w-44 h-8 text-xs" aria-label={t("common:labels.status")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("claims:filters.all_statuses")}</SelectItem>
                {INCIDENT_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`claims:incident_status.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {incidents.isLoading ? (
            <ListSkeleton />
          ) : incidents.isError ? (
            <ErrorState
              message={incidents.error instanceof Error ? incidents.error.message : undefined}
              onRetry={() => incidents.refetch()}
            />
          ) : !incidents.data || incidents.data.items.length === 0 ? (
            <EmptyState
              title={t("claims:incident.empty")}
              description={t("claims:incident.empty_hint")}
              icon={<ShieldAlert className="h-10 w-10" />}
            />
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {incidents.data.items.map((i) => (
                  <li key={i.id}>
                    <IncidentRow incident={i} />
                  </li>
                ))}
              </ul>
              <Pager page={incidentPage} pages={incidents.data.pages} onPage={setIncidentPage} />
            </>
          )}
        </TabsContent>

        <TabsContent value="claims" className="space-y-3 mt-4">
          <div className="flex justify-end">
            <Select
              value={claimStatus}
              onValueChange={(v) => {
                setClaimStatus(v as ClaimStatus | typeof ALL);
                setClaimPage(1);
              }}
            >
              <SelectTrigger className="w-44 h-8 text-xs" aria-label={t("common:labels.status")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t("claims:filters.all_statuses")}</SelectItem>
                {CLAIM_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`claims:claim_status.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {claims.isLoading ? (
            <ListSkeleton />
          ) : claims.isError ? (
            <ErrorState
              message={claims.error instanceof Error ? claims.error.message : undefined}
              onRetry={() => claims.refetch()}
            />
          ) : !claims.data || claims.data.items.length === 0 ? (
            <EmptyState
              title={t("claims:claim.empty")}
              description={t("claims:claim.empty_hint")}
              icon={<FileWarning className="h-10 w-10" />}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {claims.data.items.map((c) => (
                  <ClaimCard key={c.id} claim={c} showIncidentLink />
                ))}
              </div>
              <Pager page={claimPage} pages={claims.data.pages} onPage={setClaimPage} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
