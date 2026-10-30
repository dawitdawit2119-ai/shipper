"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { AlarmClockOff, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useContainers } from "@/app/modules/container/server/hooks/use-containers";
import { useShipments } from "@/app/modules/shipment/server/hooks/use-shipments";

type Group = {
  shipId: number | null;
  label: string;
  containers: { id: number; number: string }[];
};

/**
 * Containers that have no free-time setup, so no demurrage/detention warning
 * can be computed for them. The API only returns container ids, so we resolve
 * numbers + ships from the shipper's container list (latest 100).
 */
export function MissingFreeTimePanel({
  containerIds,
  onSetUp,
}: {
  containerIds: number[];
  onSetUp: (shipId: number, label: string) => void;
}) {
  const { t } = useTranslation(["operations"]);
  const containersQ = useContainers(
    { page: 1, per_page: 100 },
    { enabled: containerIds.length > 0 },
  );
  const shipsQ = useShipments({ page: 1, per_page: 100 });

  const groups = useMemo<Group[]>(() => {
    const byId = new Map((containersQ.data?.items ?? []).map((c) => [c.id, c]));
    const ships = new Map((shipsQ.data?.items ?? []).map((s) => [s.id, s]));
    const map = new Map<number | null, Group>();
    for (const id of containerIds) {
      const c = byId.get(id);
      const shipId = c?.ship_id ?? null;
      const ship = shipId !== null ? ships.get(shipId) : undefined;
      const g =
        map.get(shipId) ??
        ({
          shipId,
          label:
            shipId === null
              ? t("operations:demurrage.missing.unknown_ship")
              : ship?.tracking_number || `#${shipId}`,
          containers: [],
        } as Group);
      g.containers.push({ id, number: c?.container_number ?? `#${id}` });
      map.set(shipId, g);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.shipId === null ? 1 : b.shipId === null ? -1 : 0,
    );
  }, [containerIds, containersQ.data, shipsQ.data, t]);

  if (containerIds.length === 0) return null;

  return (
    <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-4">
      <div className="flex items-start gap-3">
        <AlarmClockOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold">
            {t("operations:demurrage.missing.title", { count: containerIds.length })}
          </p>
          <p className="text-sm text-muted-foreground">
            {t("operations:demurrage.missing.description")}
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {groups.map((g) => (
          <li
            key={g.shipId ?? "unknown"}
            className="flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="font-medium">{g.label}</p>
              <p className="text-xs text-muted-foreground break-words">
                {g.containers.map((c) => c.number).join(", ")}
              </p>
            </div>
            {g.shipId !== null && (
              <Button
                size="sm"
                onClick={() => onSetUp(g.shipId as number, g.label)}
                className="w-full sm:w-auto"
              >
                <Settings2 className="h-4 w-4" />
                {t("operations:demurrage.missing.cta")}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
