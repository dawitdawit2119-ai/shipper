"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  ChevronRight,
  Clock,
  Landmark,
  Package,
  Plus,
  Receipt,
  Truck,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/components/providers/AuthProvider";
import { useShipperDashboard } from "../../server/hooks/use-shipper-dashboard";
import type { CurrencyAmount, ShipperDashboard } from "../../server/types/dashboard.types";
import { toNumber } from "../../server/api/api-fetch";
import { KpiCard } from "../components/kpi-card";
import { RateRing, StatusBars } from "../components/status-bars";
import { InTransitList } from "../components/in-transit-list";
import { RouteTransitList } from "../components/route-transit-list";
import { PeriodPicker, presetPeriod, type PeriodValue } from "../components/period-picker";
import { ErrorState, SectionUnavailable } from "../components/state-blocks";
import { formatCompactMoney, formatDay, formatMoney, formatPercent } from "../lib/display";

function sumAmounts(list: CurrencyAmount[] | undefined): string {
  if (!list || list.length === 0) return formatMoney(0);
  return list.map((c) => formatMoney(c.amount, c.currency)).join(" + ");
}

export function ShipperDashboardView() {
  const { t } = useTranslation(["dashboard", "common"]);
  const { user } = useAuth();
  const [period, setPeriod] = useState<PeriodValue>(() => presetPeriod(30));
  const { data, isLoading, isError, error, refetch, isFetching } = useShipperDashboard({
    date_from: period.date_from,
    date_to: period.date_to,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">
            {t("dashboard:welcome")}
            {user?.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {data?.period
              ? t("dashboard:period.showing", {
                  from: formatDay(data.period.date_from),
                  to: formatDay(data.period.date_to),
                })
              : t("dashboard:overview")}
            {isFetching && !isLoading ? " …" : ""}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <PeriodPicker value={period} onChange={setPeriod} />
          <Button asChild size="sm" className="gap-2 self-start sm:self-end">
            <Link href="/dashboard/shipments">
              <Plus className="h-4 w-4" />
              {t("dashboard:create_shipment")}
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : isError || !data ? (
        <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
      ) : (
        <DashboardBody data={data} />
      )}
    </div>
  );
}

function DashboardBody({ data }: { data: ShipperDashboard }) {
  const { t } = useTranslation(["dashboard", "common"]);
  const ships = data.shipments?.ships ?? null;
  const late = data.late;
  const pastDue = late?.past_delivery_date ?? null;
  const etaLate = late?.eta ?? null;
  const inv = data.invoices;
  const dem = data.demurrage;
  const customs = data.customs;
  const spend = data.spend;
  const delivered = data.delivered;
  const overdue = inv ? toNumber(inv.overdue_amount) > 0 || inv.overdue_count > 0 : false;

  return (
    <>
      {data.errors.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden />
          <span>{t("dashboard:partial_data", { count: data.errors.length })}</span>
        </div>
      )}

      {/* KPI grid: 2 columns on phones, 4 on desktop */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          title={t("dashboard:kpi.shipments")}
          icon={Package}
          unavailable={!ships}
          value={ships?.total ?? 0}
          hint={
            ships
              ? t("dashboard:kpi.shipments_hint", {
                  created: ships.created_in_period,
                  completed: ships.completed_in_period,
                })
              : undefined
          }
        />
        <KpiCard
          title={t("dashboard:kpi.in_transit")}
          icon={Truck}
          unavailable={data.in_transit === null}
          value={data.in_transit?.length ?? 0}
          hint={t("dashboard:kpi.in_transit_hint")}
        />
        <KpiCard
          title={t("dashboard:kpi.late")}
          icon={Clock}
          tone={(pastDue?.past_delivery_date ?? 0) > 0 ? "bad" : "good"}
          unavailable={!pastDue && !etaLate}
          value={pastDue?.past_delivery_date ?? 0}
          hint={
            etaLate
              ? t("dashboard:kpi.late_hint", { count: etaLate.eta_after_delivery_date })
              : undefined
          }
        />
        <KpiCard
          title={t("dashboard:kpi.on_time")}
          icon={CheckCircle2}
          tone="good"
          unavailable={!delivered}
          value={formatPercent(delivered?.on_time_rate)}
          hint={
            delivered
              ? t("dashboard:kpi.on_time_hint", {
                  on_time: delivered.on_time_items,
                  total: delivered.delivered_items,
                })
              : undefined
          }
        />
        <KpiCard
          title={t("dashboard:kpi.spend")}
          icon={Wallet}
          unavailable={!spend}
          value={spend ? formatCompactMoney(spend.total, spend.currency) : undefined}
          hint={spend ? t("dashboard:kpi.spend_hint", { count: spend.accepted_items }) : undefined}
        />
        <KpiCard
          title={t("dashboard:kpi.invoices_due")}
          icon={Receipt}
          tone={overdue ? "bad" : "default"}
          unavailable={!inv}
          value={inv ? formatCompactMoney(inv.outstanding_amount) : undefined}
          hint={
            inv
              ? overdue
                ? t("dashboard:kpi.invoices_overdue", {
                    count: inv.overdue_count,
                    amount: formatCompactMoney(inv.overdue_amount),
                  })
                : t("dashboard:kpi.invoices_outstanding", { count: inv.outstanding_count })
              : undefined
          }
        />
        <KpiCard
          title={t("dashboard:kpi.demurrage")}
          icon={Anchor}
          tone={dem && dem.warning_containers + dem.accruing_containers > 0 ? "warn" : "default"}
          unavailable={!dem}
          value={dem ? dem.warning_containers + dem.accruing_containers : undefined}
          hint={
            dem
              ? t("dashboard:kpi.demurrage_hint", {
                  accruing: dem.accruing_containers,
                  warning: dem.warning_containers,
                })
              : undefined
          }
        />
        <KpiCard
          title={t("dashboard:kpi.customs")}
          icon={Landmark}
          tone={customs && customs.held > 0 ? "warn" : "default"}
          unavailable={!customs}
          value={customs ? `${customs.released}/${customs.total}` : undefined}
          hint={
            customs
              ? t("dashboard:kpi.customs_hint", { held: customs.held, in_progress: customs.in_progress })
              : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-border/60 shadow-sm min-w-0">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t("dashboard:in_transit.title")}</CardTitle>
              <CardDescription>{t("dashboard:in_transit.subtitle")}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/shipments" className="text-primary font-medium flex items-center gap-1">
                {t("common:buttons.view_all")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.in_transit === null ? <SectionUnavailable /> : <InTransitList items={data.in_transit} />}
          </CardContent>
        </Card>

        <div className="lg:col-span-3 flex flex-col gap-6 min-w-0">
          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle>{t("dashboard:by_status.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              {ships ? <StatusBars items={ships.by_status} /> : <SectionUnavailable />}
            </CardContent>
          </Card>

          <Card className="border-border/60 shadow-sm">
            <CardHeader>
              <CardTitle>{t("dashboard:delivery.title")}</CardTitle>
            </CardHeader>
            <CardContent>
              {delivered ? (
                <div className="flex items-center gap-4">
                  <RateRing rate={delivered.on_time_rate} label={t("dashboard:kpi.on_time")} />
                  <dl className="grid grid-cols-1 gap-1 text-xs">
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground">{t("dashboard:delivery.delivered")}</dt>
                      <dd className="font-semibold tabular-nums">{delivered.delivered_items}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-muted-foreground">{t("dashboard:delivery.on_time")}</dt>
                      <dd className="font-semibold tabular-nums">{delivered.on_time_items}</dd>
                    </div>
                    {delivered.avg_hours_late_when_late !== null && (
                      <div className="flex gap-2">
                        <dt className="text-muted-foreground">{t("dashboard:delivery.avg_late")}</dt>
                        <dd className="font-semibold tabular-nums">
                          {t("dashboard:units.hours", {
                            count: Math.round(delivered.avg_hours_late_when_late * 10) / 10,
                          })}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              ) : (
                <SectionUnavailable />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border/60 shadow-sm min-w-0">
          <CardHeader>
            <CardTitle>{t("dashboard:routes.title")}</CardTitle>
            <CardDescription>{t("dashboard:routes.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.transit_by_route === null ? (
              <SectionUnavailable />
            ) : (
              <RouteTransitList routes={data.transit_by_route} />
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm min-w-0">
          <CardHeader>
            <CardTitle>{t("dashboard:money.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {spend ? (
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <dt className="text-muted-foreground">{t("dashboard:money.freight")}</dt>
                <dd className="text-right font-medium tabular-nums">{formatMoney(spend.freight, spend.currency)}</dd>
                <dt className="text-muted-foreground">{t("dashboard:money.returning_fees")}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {formatMoney(spend.returning_fees, spend.currency)}
                </dd>
                <dt className="font-medium">{t("dashboard:money.total")}</dt>
                <dd className="text-right font-semibold tabular-nums">{formatMoney(spend.total, spend.currency)}</dd>
              </dl>
            ) : (
              <SectionUnavailable />
            )}
            {inv ? (
              <dl className="grid grid-cols-2 gap-2 text-xs border-t pt-3">
                <dt className="text-muted-foreground">{t("dashboard:money.outstanding")}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {formatMoney(inv.outstanding_amount)} ({inv.outstanding_count})
                </dd>
                <dt className="text-muted-foreground">{t("dashboard:money.overdue")}</dt>
                <dd className={`text-right font-medium tabular-nums ${overdue ? "text-destructive" : ""}`}>
                  {formatMoney(inv.overdue_amount)} ({inv.overdue_count})
                </dd>
                <dt className="text-muted-foreground">{t("dashboard:money.due_7_days")}</dt>
                <dd className="text-right font-medium tabular-nums">
                  {formatMoney(inv.due_next_7_days_amount)} ({inv.due_next_7_days_count})
                </dd>
                <dt className="text-muted-foreground">{t("dashboard:money.next_due")}</dt>
                <dd className="text-right font-medium">{formatDay(inv.next_due_date)}</dd>
              </dl>
            ) : (
              <SectionUnavailable />
            )}
            {dem ? (
              <dl className="grid grid-cols-2 gap-2 text-xs border-t pt-3">
                <dt className="text-muted-foreground">{t("dashboard:money.demurrage_to_date")}</dt>
                <dd className="text-right font-medium tabular-nums break-words">{sumAmounts(dem.charges_to_date)}</dd>
                <dt className="text-muted-foreground">
                  {t("dashboard:money.demurrage_projected", { date: formatDay(dem.projection_date) })}
                </dt>
                <dd className="text-right font-medium tabular-nums break-words">
                  {sumAmounts(dem.projected_charges)}
                </dd>
              </dl>
            ) : null}
            {customs && customs.by_status.length > 0 && (
              <div className="border-t pt-3">
                <p className="text-xs font-medium mb-2">{t("dashboard:customs.title")}</p>
                <StatusBars items={customs.by_status} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-7">
        <Skeleton className="lg:col-span-4 h-80 rounded-lg" />
        <Skeleton className="lg:col-span-3 h-80 rounded-lg" />
      </div>
    </div>
  );
}
