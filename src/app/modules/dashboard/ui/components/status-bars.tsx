"use client";

import { useTranslation } from "react-i18next";
import type { KeyCount } from "../../server/types/dashboard.types";
import { statusLabel } from "../lib/display";

/** Horizontal CSS bars for a list of {key, count}. No chart library. */
export function StatusBars({
  items,
  labelFor,
  emptyText,
}: {
  items: KeyCount[];
  labelFor?: (key: string | null) => string;
  emptyText?: string;
}) {
  const { t } = useTranslation("dashboard");
  const rows = items.filter((i) => i.count > 0).sort((a, b) => b.count - a.count);
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0);

  if (rows.length === 0) {
    return <p className="text-xs text-muted-foreground py-2">{emptyText ?? t("no_data_period")}</p>;
  }

  return (
    <ul className="space-y-2">
      {rows.map((r) => {
        const pct = max ? Math.max(4, Math.round((r.count / max) * 100)) : 0;
        const label = labelFor ? labelFor(r.key) : statusLabel(t, r.key);
        return (
          <li key={r.key ?? "none"} className="text-xs">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="truncate text-muted-foreground">{label}</span>
              <span className="font-semibold tabular-nums">{r.count}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden" aria-hidden>
              <div className="h-full rounded-full bg-primary/80" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Small SVG donut showing a 0..1 rate. */
export function RateRing({ rate, size = 56, label }: { rate: number | null; size?: number; label?: string }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = rate === null ? 0 : Math.min(1, Math.max(0, rate));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * value} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className={value >= 0.9 ? "stroke-emerald-500" : value >= 0.7 ? "stroke-amber-500" : "stroke-red-500"}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="fill-foreground text-[11px] font-semibold"
      >
        {rate === null ? "—" : `${Math.round(value * 100)}%`}
      </text>
    </svg>
  );
}
