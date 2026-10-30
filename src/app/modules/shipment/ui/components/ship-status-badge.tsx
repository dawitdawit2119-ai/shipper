"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  shipItemStatusVariant,
  shipStatusVariant,
} from "@/app/modules/shipment/server/types/ship-status";

/** Translated ship status label, e.g. "ready_for_pickup" -> "Ready for pickup". */
export function useShipStatusLabel() {
  const { t } = useTranslation(["shipment"]);
  return (status?: string | null) =>
    status
      ? t(`shipment:ship_status.${status}`, { defaultValue: status.replace(/_/g, " ") })
      : t("shipment:ship_status.created");
}

export function useShipItemStatusLabel() {
  const { t } = useTranslation(["shipment"]);
  return (status?: string | null) =>
    status
      ? t(`shipment:item_status.${status}`, { defaultValue: status.replace(/_/g, " ") })
      : "—";
}

export function ShipStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const label = useShipStatusLabel();
  return (
    <Badge variant={shipStatusVariant(status ?? "created")} className={cn("shrink-0", className)}>
      {label(status ?? "created")}
    </Badge>
  );
}

export function ShipItemStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const label = useShipItemStatusLabel();
  return (
    <Badge variant={shipItemStatusVariant(status)} className={cn("shrink-0", className)}>
      {label(status)}
    </Badge>
  );
}
