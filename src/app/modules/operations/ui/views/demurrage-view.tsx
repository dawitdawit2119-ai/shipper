"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlarmClock, CalendarDays } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useDemurrageDashboard } from "../../server/hooks/use-operations";
import type { ContainerDemurrageStatus, DemurrageState } from "../../server/types/operations.types";
import {
  ContainerDemurrageRow,
  CurrencyTotals,
  ProjectDaysSelect,
  sortByUrgency,
  TwoClocksExplainer,
} from "../components/demurrage/demurrage-parts";
import { MissingFreeTimePanel } from "../components/demurrage/missing-free-time-panel";
import { ShipFreeTimeSheet } from "../components/demurrage/ship-free-time-sheet";
import {
  ContainerFreeTimeDialog,
  type ContainerFreeTimeTarget,
} from "../components/demurrage/container-free-time-dialog";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "../components/common/state-blocks";
import { fmtDate } from "../../lib/format";

const SUMMARY_STATES: DemurrageState[] = ["accruing", "warning", "ok"];

export function DemurrageView() {
  const { t } = useTranslation(["operations"]);
  const [projectDays, setProjectDays] = useState(7);
  const [includeClosed, setIncludeClosed] = useState(false);
  const [setupShip, setSetupShip] = useState<{ id: number; label: string } | null>(null);
  const [editTarget, setEditTarget] = useState<ContainerFreeTimeTarget | null>(null);

  const { data, isLoading, error, refetch, isFetching } = useDemurrageDashboard(
    projectDays,
    includeClosed,
  );
  const items = sortByUrgency(data?.items ?? []);
  const counts = items.reduce<Record<string, number>>((acc, i) => {
    acc[i.state] = (acc[i.state] ?? 0) + 1;
    return acc;
  }, {});

  const onEdit = (item: ContainerDemurrageStatus) => {
    if (!item.ship_id) return;
    setEditTarget({
      containerId: item.container_id,
      containerNumber: item.container_number,
      shipId: item.ship_id,
      isReturning: item.is_returning,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {t("operations:demurrage.page_title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("operations:demurrage.page_subtitle")}
          </p>
        </div>
        <ProjectDaysSelect value={projectDays} onChange={setProjectDays} />
      </div>

      <TwoClocksExplainer defaultOpen />

      {isLoading && <LoadingBlock rows={5} />}
      {error && !isLoading && <ErrorBlock error={error} onRetry={() => refetch()} />}

      {data && (
        <div className={isFetching ? "space-y-6 opacity-80" : "space-y-6"}>
          <MissingFreeTimePanel
            containerIds={data.containers_missing_free_time}
            onSetUp={(id, label) => setSetupShip({ id, label })}
          />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{t("operations:demurrage.totals.title")}</h2>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" />
                {t("operations:demurrage.as_of", { date: fmtDate(data.as_of) })}
              </span>
            </div>
            <CurrencyTotals
              toDate={data.totals_to_date}
              projected={data.totals_projected}
              projectionDate={data.projection_date}
            />
          </section>

          <Card>
            <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlarmClock className="h-5 w-5 text-primary" />
                  {t("operations:demurrage.containers_title")}
                </CardTitle>
                <CardDescription className="flex flex-wrap gap-x-3">
                  {SUMMARY_STATES.map((s) => (
                    <span key={s}>
                      {t(`operations:demurrage.state.${s}`)}: {counts[s] ?? 0}
                    </span>
                  ))}
                </CardDescription>
              </div>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Switch checked={includeClosed} onCheckedChange={setIncludeClosed} />
                {t("operations:demurrage.include_closed")}
              </label>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <EmptyBlock
                  icon={<AlarmClock className="h-8 w-8" />}
                  title={t("operations:demurrage.empty_title")}
                  description={t("operations:demurrage.empty_description")}
                />
              ) : (
                <ul className="space-y-2">
                  {items.map((item) => (
                    <ContainerDemurrageRow key={item.container_id} item={item} onEdit={onEdit} />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <ShipFreeTimeSheet
        shipId={setupShip?.id ?? null}
        open={setupShip !== null}
        onOpenChange={(o) => !o && setSetupShip(null)}
        title={setupShip?.label}
      />
      <ContainerFreeTimeDialog
        target={editTarget}
        onOpenChange={(o) => !o && setEditTarget(null)}
      />
    </div>
  );
}
