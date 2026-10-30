"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  Flag,
  Gauge,
  MapPin,
  Route,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useShipEta,
  useShipMilestones,
} from "@/app/modules/shipment/server/hooks/use-ship-tracking-progress";
import { isTrackableShipStatus } from "@/app/modules/shipment/server/types/ship-status";
import type { ShipItemEta, ShipMilestone } from "@/app/modules/shipment/server/types/tracking.types";
import { formatDateLong } from "@/lib/format";
import { ShipItemStatusBadge } from "./ship-status-badge";

/** Corridor stages, in the order a Djibouti import goes through them. */
const STAGES = ["picked_up", "gate_out", "border", "dry_port", "customs_cleared", "delivered"] as const;
type Stage = (typeof STAGES)[number];

function stageOf(m: ShipMilestone): Stage | null {
  switch (m.type) {
    case "picked_up":
      return "picked_up";
    case "gate_out":
      return "gate_out";
    case "customs_cleared":
      return "customs_cleared";
    case "delivered":
      return "delivered";
    case "exited":
      if (m.geofence_type === "port") return "gate_out";
      if (m.geofence_type === "border") return "border";
      return null;
    case "entered":
      if (m.geofence_type === "border") return "border";
      if (m.geofence_type === "dry_port") return "dry_port";
      return null;
    default:
      return null;
  }
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return formatDateLong(value, { hour: "2-digit", minute: "2-digit" });
}

function useMilestoneLabel() {
  const { t } = useTranslation(["shipment"]);
  return (m: ShipMilestone) => {
    const place =
      m.geofence_name ||
      (m.geofence_type ? t(`shipment:milestones.place_type.${m.geofence_type}`) : "");
    switch (m.type) {
      case "entered":
        return t("shipment:milestones.type.entered", { place });
      case "exited":
        return t("shipment:milestones.type.exited", { place });
      default:
        return t(`shipment:milestones.type.${m.type}`, { place, defaultValue: m.type });
    }
  };
}

function EtaBlock({ eta }: { eta?: ShipItemEta }) {
  const { t } = useTranslation(["shipment"]);
  if (!eta) {
    return <p className="text-xs text-muted-foreground">{t("shipment:eta.not_available")}</p>;
  }
  if (eta.status === "delivered") {
    return <p className="text-xs text-emerald-600">{t("shipment:eta.delivered")}</p>;
  }
  return (
    <div className="space-y-1 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
          <Clock className="h-3.5 w-3.5" />
          {eta.eta ? formatDateTime(eta.eta) : t("shipment:eta.not_available")}
        </span>
        {eta.late ? (
          <Badge variant="destructive" className="gap-1">
            <AlertTriangle className="h-3 w-3" />
            {t("shipment:eta.late")}
          </Badge>
        ) : eta.eta ? (
          <Badge variant="success">{t("shipment:eta.on_time")}</Badge>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground">
        {eta.delivery_date && (
          <span className="flex items-center gap-1">
            <Flag className="h-3 w-3" />
            {t("shipment:eta.due", { date: formatDateLong(eta.delivery_date) })}
          </span>
        )}
        {eta.remaining_km != null && (
          <span className="flex items-center gap-1">
            <Route className="h-3 w-3" />
            {t("shipment:eta.remaining_km", { km: Math.round(eta.remaining_km) })}
          </span>
        )}
        {eta.speed_kmh != null && (
          <span className="flex items-center gap-1">
            <Gauge className="h-3 w-3" />
            {t("shipment:eta.speed", { speed: Math.round(eta.speed_kmh) })}
          </span>
        )}
        {eta.confidence != null && (
          <span>{t("shipment:eta.confidence", { pct: Math.round(eta.confidence * 100) })}</span>
        )}
      </div>
    </div>
  );
}

export function ShipmentMilestonesCard({
  shipId,
  shipStatus,
}: {
  shipId: number;
  shipStatus?: string | null;
}) {
  const { t } = useTranslation(["shipment"]);
  const live = isTrackableShipStatus(shipStatus);
  const { data: milestones = [], isLoading: mLoading, error: mError } = useShipMilestones(
    shipId,
    true,
    live,
  );
  const { data: etas = [], isLoading: eLoading } = useShipEta(shipId, true, live);
  const label = useMilestoneLabel();

  const items = useMemo(() => {
    const ids = new Set<number>();
    etas.forEach((e) => ids.add(e.ship_item_id));
    milestones.forEach((m) => ids.add(m.ship_item_id));
    return Array.from(ids)
      .sort((a, b) => a - b)
      .map((id, idx) => {
        const events = milestones
          .filter((m) => m.ship_item_id === id)
          .sort((a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime());
        const reached = new Map<Stage, string>();
        events.forEach((m) => {
          const s = stageOf(m);
          if (s && !reached.has(s)) reached.set(s, m.occurred_at);
        });
        const hold = events.some((m) => m.type === "customs_hold") && !reached.has("customs_cleared");
        return {
          id,
          number: idx + 1,
          events,
          reached,
          hold,
          eta: etas.find((e) => e.ship_item_id === id),
        };
      });
  }, [milestones, etas]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="h-4 w-4 text-primary" />
          {t("shipment:milestones.title")}
        </CardTitle>
        <CardDescription>{t("shipment:milestones.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {mLoading || eLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : mError ? (
          <p className="text-sm text-muted-foreground">
            {t("shipment:milestones.unavailable")} ({mError.message})
          </p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("shipment:milestones.empty")}</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="rounded-lg border p-3 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="text-sm font-semibold">
                  {t("shipment:milestones.load_n", { n: item.number, id: item.id })}
                </p>
                {item.eta?.status && <ShipItemStatusBadge status={item.eta.status} />}
              </div>

              <EtaBlock eta={item.eta} />

              {/* Corridor stages */}
              <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {STAGES.map((stage) => {
                  const at = item.reached.get(stage);
                  const isHold = stage === "customs_cleared" && item.hold;
                  return (
                    <li
                      key={stage}
                      className={cn(
                        "rounded-md border px-2 py-1.5 text-center",
                        at && "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30",
                        isHold && "border-amber-300 bg-amber-50 dark:bg-amber-950/30",
                      )}
                    >
                      <div className="flex justify-center">
                        {at ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : isHold ? (
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground/50" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium leading-tight">
                        {isHold
                          ? t("shipment:milestones.stage.customs_hold")
                          : t(`shipment:milestones.stage.${stage}`)}
                      </p>
                      {at && (
                        <p className="text-[10px] text-muted-foreground">
                          {formatDateLong(at, { month: "short", day: "numeric", year: undefined })}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>

              {/* Event log */}
              {item.events.length > 0 && (
                <ul className="space-y-2 border-l pl-4">
                  {item.events.map((m) => (
                    <li key={m.id} className="relative text-sm">
                      <span
                        className={cn(
                          "absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full",
                          m.type === "customs_hold" ? "bg-amber-500" : "bg-primary",
                        )}
                      />
                      <p className="font-medium">{label(m)}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(m.occurred_at)} ·{" "}
                        {t(`shipment:milestones.source.${m.source}`)}
                      </p>
                      {m.note && <p className="text-xs text-muted-foreground">{m.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
