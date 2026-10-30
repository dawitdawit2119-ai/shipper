"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  Anchor,
  ChevronDown,
  Info,
  Pencil,
  RotateCcw,
  Timer,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  ChargeClock,
  ContainerDemurrageStatus,
  DemurrageState,
  MoneyMap,
} from "./demurrage-types";
import { fmtDate, formatMoney, toNumber } from "../../../lib/format";

/* ------------------------------------------------------------------ state */

const STATE_RANK: Record<DemurrageState, number> = {
  accruing: 0,
  warning: 1,
  ok: 2,
  closed: 3,
};

/** Backend already sorts by urgency; keep a stable client-side guarantee. */
export function sortByUrgency(items: ContainerDemurrageStatus[]) {
  return [...items].sort((a, b) => {
    const r = (STATE_RANK[a.state] ?? 9) - (STATE_RANK[b.state] ?? 9);
    if (r !== 0) return r;
    return (a.free_days_left ?? 9999) - (b.free_days_left ?? 9999);
  });
}

export function DemurrageStateBadge({ state }: { state: DemurrageState }) {
  const { t } = useTranslation(["operations"]);
  const variant =
    state === "accruing"
      ? "destructive"
      : state === "warning"
        ? "warning"
        : state === "ok"
          ? "success"
          : "secondary";
  return (
    <Badge variant={variant}>
      {t(`operations:demurrage.state.${state}`, { defaultValue: state })}
    </Badge>
  );
}

/* ------------------------------------------------------- project days */

export const PROJECT_DAY_OPTIONS = [0, 3, 7, 14, 30, 60] as const;

export function ProjectDaysSelect({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const { t } = useTranslation(["operations"]);
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground whitespace-nowrap">
        {t("operations:demurrage.project.label")}
      </span>
      <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger className="w-40" aria-label={t("operations:demurrage.project.label")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PROJECT_DAY_OPTIONS.map((d) => (
            <SelectItem key={d} value={String(d)}>
              {d === 0
                ? t("operations:demurrage.project.today")
                : t("operations:demurrage.project.days", { count: d })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/* ------------------------------------------------------------- totals */

export function CurrencyTotals({
  toDate,
  projected,
  projectionDate,
}: {
  toDate: MoneyMap;
  projected: MoneyMap;
  projectionDate: string;
}) {
  const { t } = useTranslation(["operations"]);
  const currencies = Array.from(
    new Set([...Object.keys(toDate), ...Object.keys(projected)]),
  ).sort();

  if (currencies.length === 0) {
    return (
      <div className="rounded-md border p-4 text-sm text-muted-foreground">
        {t("operations:demurrage.totals.none")}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {currencies.map((c) => {
        const now = toNumber(toDate[c]);
        return (
          <div key={c} className="rounded-md border p-4">
            <p className="text-xs font-medium text-muted-foreground">{c}</p>
            <p
              className={cn(
                "mt-1 text-xl font-bold tabular-nums",
                now > 0 && "text-destructive",
              )}
            >
              {formatMoney(toDate[c], c)}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.totals.to_date")}
            </p>
            <p className="mt-2 flex items-center gap-1 text-sm tabular-nums">
              <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
              {formatMoney(projected[c], c)}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.totals.projected", {
                date: fmtDate(projectionDate),
              })}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------- explainer */

export function TwoClocksExplainer({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { t } = useTranslation(["operations"]);
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-md border bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm font-medium"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2">
          <Info className="h-4 w-4 text-primary" />
          {t("operations:demurrage.explainer.title")}
        </span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-3 border-t p-3 text-sm sm:grid-cols-2">
          <div className="flex gap-2">
            <Anchor className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">{t("operations:demurrage.clock.port")}</p>
              <p className="text-muted-foreground">
                {t("operations:demurrage.explainer.port")}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">{t("operations:demurrage.clock.detention")}</p>
              <p className="text-muted-foreground">
                {t("operations:demurrage.explainer.detention")}
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground sm:col-span-2">
            {t("operations:demurrage.explainer.tiers")}
          </p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------- clock detail */

function ClockDetail({
  label,
  clock,
  currency,
  active,
}: {
  label: string;
  clock: ChargeClock;
  currency: string;
  active: boolean;
}) {
  const { t } = useTranslation(["operations"]);
  const status = clock.running
    ? t("operations:demurrage.clock.running")
    : clock.stopped_at
      ? t("operations:demurrage.clock.stopped", { date: fmtDate(clock.stopped_at) })
      : t("operations:demurrage.clock.not_started");
  return (
    <div className={cn("rounded-md border p-3 text-sm", active && "border-primary/50 bg-primary/5")}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{status}</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.started")}</dt>
        <dd className="text-right">{fmtDate(clock.started_at)}</dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.free_days")}</dt>
        <dd className="text-right tabular-nums">{clock.free_days}</dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.days_used")}</dt>
        <dd className="text-right tabular-nums">{clock.days_used}</dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.last_free_day")}</dt>
        <dd className="text-right">{fmtDate(clock.last_free_day)}</dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.chargeable_days")}</dt>
        <dd className="text-right tabular-nums">{clock.chargeable_days}</dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.charges_to_date")}</dt>
        <dd className="text-right font-medium tabular-nums">
          {formatMoney(clock.charges_to_date, currency)}
        </dd>
        <dt className="text-muted-foreground">{t("operations:demurrage.fields.projected")}</dt>
        <dd className="text-right tabular-nums">
          {formatMoney(clock.projected_charges, currency)}
        </dd>
      </dl>
    </div>
  );
}

/* --------------------------------------------------- container row */

export function ContainerDemurrageRow({
  item,
  onEdit,
  showShipment = true,
}: {
  item: ContainerDemurrageStatus;
  onEdit?: (item: ContainerDemurrageStatus) => void;
  showShipment?: boolean;
}) {
  const { t } = useTranslation(["operations"]);
  const [open, setOpen] = useState(false);
  const activeClock =
    item.active_clock === "detention" && item.detention ? item.detention : item.port;
  const charges = toNumber(item.total_charges_to_date);

  return (
    <li
      className={cn(
        "rounded-md border",
        item.state === "accruing" && "border-destructive/40 bg-destructive/5",
        item.state === "warning" && "border-amber-500/40 bg-amber-500/5",
      )}
    >
      <div className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_auto] sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold break-all">{item.container_number}</span>
            <DemurrageStateBadge state={item.state} />
            {item.is_returning && (
              <Badge variant="outline">{t("operations:demurrage.returning")}</Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {showShipment && item.ship_id ? (
              <Link
                href={`/dashboard/shipments/placeholder?id=${item.ship_id}`}
                className="text-primary hover:underline"
              >
                {item.tracking_number || `#${item.ship_id}`}
              </Link>
            ) : null}
            {showShipment && item.ship_id && item.shipping_line ? " · " : ""}
            {item.shipping_line}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm sm:contents">
          <div>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.fields.active_clock")}
            </p>
            <p className="flex items-center gap-1 font-medium">
              <Timer className="h-3.5 w-3.5 text-muted-foreground" />
              {item.active_clock
                ? t(`operations:demurrage.clock.${item.active_clock}`)
                : t("operations:demurrage.clock.all_stopped")}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.fields.free_days_left")}
            </p>
            <p
              className={cn(
                "font-medium tabular-nums",
                item.state === "warning" && "text-amber-600",
                item.state === "accruing" && "text-destructive",
              )}
            >
              {item.free_days_left ?? "—"}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {t("operations:demurrage.fields.days_used_of", {
                  used: activeClock.days_used,
                  free: activeClock.free_days,
                })}
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.fields.charges_to_date")}
            </p>
            <p className={cn("font-semibold tabular-nums", charges > 0 && "text-destructive")}>
              {formatMoney(item.total_charges_to_date, item.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.fields.projected_on", {
                date: fmtDate(item.projection_date),
              })}
            </p>
            <p className="font-medium tabular-nums">
              {formatMoney(item.total_projected_charges, item.currency)}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-1">
          {onEdit && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onEdit(item)}
              aria-label={t("operations:demurrage.edit.action_for", {
                container: item.container_number,
              })}
            >
              <Pencil className="h-4 w-4" />
              <span className="sm:hidden lg:inline">{t("operations:common.edit")}</span>
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={t("operations:demurrage.details")}
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </Button>
        </div>
      </div>
      {open && (
        <div className="grid gap-3 border-t p-3 sm:grid-cols-2">
          <ClockDetail
            label={t("operations:demurrage.clock.port")}
            clock={item.port}
            currency={item.currency}
            active={item.active_clock === "port"}
          />
          {item.detention ? (
            <ClockDetail
              label={t("operations:demurrage.clock.detention")}
              clock={item.detention}
              currency={item.currency}
              active={item.active_clock === "detention"}
            />
          ) : (
            <div className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
              {t("operations:demurrage.clock.detention_not_applicable")}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
