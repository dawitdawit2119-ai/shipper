"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ChevronRight, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { InTransitItem } from "../../server/types/dashboard.types";
import { formatDateTime, humanize, shipmentHref, statusLabel } from "../lib/display";
import { EmptyState } from "./state-blocks";

export function InTransitList({ items, limit = 8 }: { items: InTransitItem[]; limit?: number }) {
  const { t } = useTranslation("dashboard");

  if (items.length === 0) {
    return (
      <EmptyState
        title={t("in_transit.empty")}
        description={t("in_transit.empty_hint")}
        icon={<Truck className="h-10 w-10" aria-hidden />}
      />
    );
  }

  // Late first, then soonest ETA
  const sorted = [...items].sort((a, b) => {
    if (a.late !== b.late) return a.late ? -1 : 1;
    const ea = a.eta ? new Date(a.eta).getTime() : Number.MAX_SAFE_INTEGER;
    const eb = b.eta ? new Date(b.eta).getTime() : Number.MAX_SAFE_INTEGER;
    return ea - eb;
  });

  return (
    <ul className="flex flex-col gap-2">
      {sorted.slice(0, limit).map((it) => (
        <li key={it.ship_item_id}>
          <Link
            href={shipmentHref(it.ship_id)}
            className="flex items-center gap-3 rounded-xl border border-border/50 bg-background p-3 shadow-sm transition-all hover:border-primary/30 hover:shadow-md group"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{it.tracking_number}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {it.late ? (
                    <Badge variant="destructive" className="text-[10px] uppercase">
                      {t("in_transit.late")}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[10px] uppercase bg-primary/10 text-primary border-primary/20">
                      {statusLabel(t, it.status)}
                    </Badge>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {humanize(it.origin)} → {humanize(it.destination)}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                <span>
                  {t("in_transit.eta")}: <span className="text-foreground font-medium">{formatDateTime(it.eta)}</span>
                </span>
                {it.delivery_date && (
                  <span>
                    {t("in_transit.due")}: {formatDateTime(it.delivery_date)}
                  </span>
                )}
                {it.remaining_km !== null && (
                  <span>{t("in_transit.remaining_km", { km: Math.round(it.remaining_km) })}</span>
                )}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-primary opacity-60 group-hover:opacity-100 shrink-0" />
          </Link>
        </li>
      ))}
      {sorted.length > limit && (
        <li className="text-center text-xs text-muted-foreground pt-1">
          {t("in_transit.more", { count: sorted.length - limit })}
        </li>
      )}
    </ul>
  );
}
