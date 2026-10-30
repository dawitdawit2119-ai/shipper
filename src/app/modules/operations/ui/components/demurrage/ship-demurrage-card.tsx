"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlarmClock, AlarmClockOff, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useShipDemurrage } from "../../../server/hooks/use-operations";
import type { ContainerDemurrageStatus } from "../../../server/types/operations.types";
import {
  ContainerDemurrageRow,
  CurrencyTotals,
  ProjectDaysSelect,
  sortByUrgency,
  TwoClocksExplainer,
} from "./demurrage-parts";
import { ShipFreeTimeSheet } from "./ship-free-time-sheet";
import {
  ContainerFreeTimeDialog,
  type ContainerFreeTimeTarget,
} from "./container-free-time-dialog";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "../common/state-blocks";

/**
 * Detention & demurrage of one shipment: per-container clocks, totals,
 * free-time setup (bulk) and per-container edit.
 */
export function ShipDemurrageCard({
  shipId,
  trackingNumber,
  className,
}: {
  shipId: number;
  trackingNumber?: string | null;
  className?: string;
}) {
  const { t } = useTranslation(["operations"]);
  const [projectDays, setProjectDays] = useState(7);
  const [setupOpen, setSetupOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ContainerFreeTimeTarget | null>(null);
  const { data, isLoading, error, refetch } = useShipDemurrage(shipId, projectDays);

  const items = sortByUrgency(data?.items ?? []);
  const missing = data?.containers_missing_free_time ?? [];

  const onEdit = (item: ContainerDemurrageStatus) =>
    setEditTarget({
      containerId: item.container_id,
      containerNumber: item.container_number,
      shipId,
      isReturning: item.is_returning,
    });

  return (
    <Card className={className}>
      <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlarmClock className="h-5 w-5 text-primary" />
            {t("operations:demurrage.ship_title")}
          </CardTitle>
          <CardDescription>{t("operations:demurrage.ship_description")}</CardDescription>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <ProjectDaysSelect value={projectDays} onChange={setProjectDays} />
          <Button variant="outline" size="sm" onClick={() => setSetupOpen(true)}>
            <Settings2 className="h-4 w-4" />
            {t("operations:demurrage.setup.open")}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <TwoClocksExplainer />
        {isLoading && <LoadingBlock rows={3} />}
        {error && !isLoading && <ErrorBlock error={error} onRetry={() => refetch()} />}

        {data && missing.length > 0 && (
          <div className="flex flex-col gap-3 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm">
              <AlarmClockOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              {t("operations:demurrage.missing.ship_notice", { count: missing.length })}
            </p>
            <Button size="sm" onClick={() => setSetupOpen(true)} className="w-full sm:w-auto">
              {t("operations:demurrage.missing.cta")}
            </Button>
          </div>
        )}

        {data && items.length === 0 && missing.length === 0 && (
          <EmptyBlock
            icon={<AlarmClock className="h-8 w-8" />}
            title={t("operations:demurrage.empty_ship_title")}
            description={t("operations:demurrage.empty_ship_description")}
          />
        )}

        {data && items.length > 0 && (
          <>
            <CurrencyTotals
              toDate={data.totals_to_date}
              projected={data.totals_projected}
              projectionDate={data.projection_date}
            />
            <ul className="space-y-2">
              {items.map((item) => (
                <ContainerDemurrageRow
                  key={item.container_id}
                  item={item}
                  onEdit={onEdit}
                  showShipment={false}
                />
              ))}
            </ul>
          </>
        )}
      </CardContent>

      <ShipFreeTimeSheet
        shipId={shipId}
        open={setupOpen}
        onOpenChange={setSetupOpen}
        title={trackingNumber ?? undefined}
      />
      <ContainerFreeTimeDialog
        target={editTarget}
        onOpenChange={(o) => !o && setEditTarget(null)}
      />
    </Card>
  );
}
