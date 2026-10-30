"use client";

import { useTranslation } from "react-i18next";
import type { RouteTransit } from "../../server/types/dashboard.types";
import { formatHours, formatPercent, humanize } from "../lib/display";

export function RouteTransitList({ routes }: { routes: RouteTransit[] }) {
  const { t } = useTranslation("dashboard");
  const rows = routes.filter((r) => r.delivered_items > 0);
  if (rows.length === 0) {
    return <p className="text-xs text-muted-foreground py-2">{t("routes.empty")}</p>;
  }
  const max = rows.reduce((m, r) => Math.max(m, r.avg_transit_hours ?? 0), 0);

  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = max && r.avg_transit_hours ? Math.max(4, Math.round((r.avg_transit_hours / max) * 100)) : 0;
        const name =
          r.origin || r.destination ? `${humanize(r.origin)} → ${humanize(r.destination)}` : r.route;
        return (
          <li key={r.route} className="text-xs">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="truncate font-medium">{name}</span>
              <span className="font-semibold tabular-nums shrink-0">{formatHours(t, r.avg_transit_hours)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden" aria-hidden>
              <div className="h-full rounded-full bg-sky-500/80" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
              <span>{t("routes.delivered", { count: r.delivered_items })}</span>
              <span>
                {t("routes.median")}: {formatHours(t, r.median_transit_hours)}
              </span>
              <span>
                {t("routes.on_time")}: {formatPercent(r.on_time_rate)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
