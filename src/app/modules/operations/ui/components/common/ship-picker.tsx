"use client";

import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useShipments } from "@/app/modules/shipment/server/hooks/use-shipments";
import { cn } from "@/lib/utils";

function prettyLocation(s?: string) {
  if (!s) return "";
  return s
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Pick one of the shipper's shipments (latest 100). */
export function ShipPicker({
  value,
  onChange,
  className,
}: {
  value: number | null;
  onChange: (shipId: number) => void;
  className?: string;
}) {
  const { t } = useTranslation(["operations"]);
  const { data, isLoading, error } = useShipments({ page: 1, per_page: 100 });
  const ships = data?.items ?? [];

  if (isLoading) return <Skeleton className={cn("h-9 w-full sm:w-80", className)} />;

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {t("operations:ship_picker.load_error")}
      </p>
    );
  }

  return (
    <div className={cn("w-full sm:w-96", className)}>
      <Select
        value={value ? String(value) : undefined}
        onValueChange={(v) => onChange(Number(v))}
      >
        <SelectTrigger
          className="w-full"
          aria-label={t("operations:ship_picker.label")}
        >
          <SelectValue placeholder={t("operations:ship_picker.placeholder")} />
        </SelectTrigger>
        <SelectContent>
          {ships.length === 0 && (
            <div className="px-2 py-1.5 text-sm text-muted-foreground">
              {t("operations:ship_picker.empty")}
            </div>
          )}
          {ships.map((s) => (
            <SelectItem key={s.id} value={String(s.id)}>
              <span className="font-medium">
                {s.tracking_number || `#${s.id}`}
              </span>
              <span className="ml-2 text-muted-foreground">
                {prettyLocation(s.origin)} → {prettyLocation(s.destination)}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
