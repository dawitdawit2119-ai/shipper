"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, Info, Sparkles, FileSignature } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  useContractRates,
  usePriceEstimate,
  useShipPriceEstimate,
} from "@/app/modules/shipment/server/hooks/use-price-estimate";
import { toBackendLocation, toNumber } from "@/app/modules/shipment/server/api/http";
import type {
  ContainerSize,
  ContractRate,
  EstimateConfidence,
  PriceEstimate,
  PriceEstimateParams,
} from "@/app/modules/shipment/server/types/pricing.types";
import { formatDateShort } from "@/lib/format";
import { formatMoney, hasValue } from "./format-money";

const CONFIDENCE_CLASS: Record<EstimateConfidence, string> = {
  contract: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200 border-0",
  high: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-0",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-0",
  low: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200 border-0",
  none: "bg-muted text-muted-foreground border-0",
};

function sizeLabel(size: string) {
  return size === "forty_feet" ? "40ft" : size === "twenty_feet" ? "20ft" : size;
}

/* -------------------------------------------------------------------------- */
/* Result                                                                      */
/* -------------------------------------------------------------------------- */

function EstimateResult({ estimate }: { estimate: PriceEstimate }) {
  const { t } = useTranslation(["shipment"]);
  const [showLoads, setShowLoads] = useState(false);
  const cur = estimate.currency || "ETB";
  const noData = estimate.confidence === "none" || !hasValue(estimate.suggested_price);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className={CONFIDENCE_CLASS[estimate.confidence] ?? CONFIDENCE_CLASS.none}>
          {t(`shipment:estimate.confidence.${estimate.confidence}`)}
        </Badge>
        {hasValue(estimate.data_points) && estimate.confidence !== "contract" && (
          <span className="text-xs text-muted-foreground">
            {t("shipment:estimate.data_points", { count: estimate.data_points ?? 0 })}
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          {t("shipment:estimate.truck_loads", { count: estimate.truck_loads })}
        </span>
      </div>

      {noData ? (
        <p className="text-sm text-muted-foreground">{t("shipment:estimate.no_data")}</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-lg border bg-primary/5 p-3">
            <p className="text-xs text-muted-foreground">{t("shipment:estimate.suggested")}</p>
            <p className="text-xl font-bold text-foreground">
              {formatMoney(estimate.suggested_price, cur, 0)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t("shipment:estimate.low")}</p>
            <p className="text-base font-semibold">{formatMoney(estimate.price_low, cur, 0)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t("shipment:estimate.high")}</p>
            <p className="text-base font-semibold">{formatMoney(estimate.price_high, cur, 0)}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {toNumber(estimate.returning_fee_total) > 0 && (
          <span>
            {t("shipment:estimate.returning_fee_total", {
              amount: formatMoney(estimate.returning_fee_total, cur, 0),
            })}
          </span>
        )}
        {toNumber(estimate.fuel_surcharge_pct) > 0 && (
          <span>
            {t("shipment:estimate.fuel_surcharge", { pct: toNumber(estimate.fuel_surcharge_pct) })}
          </span>
        )}
        <span>{t("shipment:estimate.history_days", { count: estimate.history_days })}</span>
      </div>

      {estimate.note && (
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          {estimate.note}
        </p>
      )}

      {estimate.loads.length > 0 && (
        <div className="rounded-md border">
          <button
            type="button"
            className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/40"
            onClick={() => setShowLoads((v) => !v)}
          >
            {t("shipment:estimate.per_load", { count: estimate.loads.length })}
            {showLoads ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {showLoads && (
            <div className="divide-y border-t">
              {estimate.loads.map((load) => {
                const points = load.quote_data_points + load.history_data_points;
                return (
                  <div key={load.load_number} className="px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">
                        {t("shipment:estimate.load_n", { n: load.load_number })} ·{" "}
                        {load.container_count} × {sizeLabel(load.container_size)}
                        {load.is_returning && (
                          <span className="ml-1 text-xs text-amber-600">
                            ({t("shipment:estimate.returning")})
                          </span>
                        )}
                      </span>
                      <span className="font-semibold">
                        {hasValue(load.suggested)
                          ? formatMoney(load.suggested, cur, 0)
                          : t("shipment:estimate.no_price")}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                      {hasValue(load.low) && hasValue(load.high) && (
                        <span>
                          {formatMoney(load.low, cur, 0)} – {formatMoney(load.high, cur, 0)}
                        </span>
                      )}
                      {load.weight_kg ? <span>{Math.round(load.weight_kg).toLocaleString()} kg</span> : null}
                      {load.price_source && (
                        <span>
                          {t(`shipment:estimate.source.${load.price_source.replace("+", "_")}`, {
                            defaultValue: load.price_source,
                          })}
                        </span>
                      )}
                      {load.price_source !== "contract" && (
                        <span>{t("shipment:estimate.data_points", { count: points })}</span>
                      )}
                      {toNumber(load.returning_fee) > 0 && (
                        <span>
                          {t("shipment:estimate.incl_returning_fee", {
                            amount: formatMoney(load.returning_fee, cur, 0),
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Contract rates                                                              */
/* -------------------------------------------------------------------------- */

function sameLocation(a?: string | null, b?: string | null) {
  return !!a && !!b && toBackendLocation(a) === toBackendLocation(b);
}

export function ContractRatesList({
  origin,
  destination,
  compact,
}: {
  origin?: string | null;
  destination?: string | null;
  compact?: boolean;
}) {
  const { t } = useTranslation(["shipment"]);
  const { data } = useContractRates();
  const rates: ContractRate[] = useMemo(() => {
    const all = data?.items ?? [];
    if (!origin || !destination) return all;
    return all.filter((r) => sameLocation(r.origin, origin) && sameLocation(r.destination, destination));
  }, [data?.items, origin, destination]);

  if (rates.length === 0) return null;

  return (
    <div className={cn("rounded-md border border-violet-200 bg-violet-50/50 dark:bg-violet-950/20 p-3", compact && "p-2")}>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-violet-900 dark:text-violet-200">
        <FileSignature className="h-4 w-4" />
        {t("shipment:estimate.contract_rates_title")}
      </p>
      <ul className="space-y-1 text-sm">
        {rates.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {r.origin} → {r.destination} · {sizeLabel(r.container_size)}
            </span>
            <span className="font-semibold">
              {formatMoney(r.price, r.currency, 0)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {t(`shipment:estimate.price_unit.${r.price_unit}`)}
              </span>
            </span>
            <span className="w-full text-xs text-muted-foreground">
              {t("shipment:estimate.valid_range", {
                from: formatDateShort(r.valid_from),
                to: r.valid_to ? formatDateShort(r.valid_to) : t("shipment:estimate.open_ended"),
              })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Cards                                                                       */
/* -------------------------------------------------------------------------- */

function EstimateShell({
  children,
  description,
  bare,
}: {
  children: ReactNode;
  description?: string;
  bare?: boolean;
}) {
  const { t } = useTranslation(["shipment"]);
  if (bare) {
    return (
      <div className="space-y-3 rounded-md border p-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary" />
          {t("shipment:estimate.title")}
        </p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {children}
      </div>
    );
  }
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" />
          {t("shipment:estimate.title")}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
  );
}

function EstimateBody({
  isLoading,
  error,
  estimate,
}: {
  isLoading: boolean;
  error: Error | null;
  estimate?: PriceEstimate;
}) {
  const { t } = useTranslation(["shipment"]);
  if (isLoading) return <Skeleton className="h-24 w-full" />;
  if (error) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("shipment:estimate.unavailable")} {error.message ? `(${error.message})` : ""}
      </p>
    );
  }
  if (!estimate) return null;
  return <EstimateResult estimate={estimate} />;
}

/** Estimate for an existing ship (built from its assigned containers). */
export function ShipPriceEstimateCard({
  shipId,
  origin,
  destination,
  hasContainers,
  bare,
}: {
  shipId: number;
  origin?: string;
  destination?: string;
  hasContainers: boolean;
  bare?: boolean;
}) {
  const { t } = useTranslation(["shipment"]);
  const { data, isLoading, error } = useShipPriceEstimate(shipId, hasContainers);
  return (
    <EstimateShell bare={bare} description={t("shipment:estimate.ship_description")}>
      {hasContainers ? (
        <EstimateBody isLoading={isLoading} error={error} estimate={data} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("shipment:estimate.add_containers_hint")}</p>
      )}
      <ContractRatesList origin={origin} destination={destination} />
    </EstimateShell>
  );
}

/** Estimate while creating a shipment: route from the form + a few container inputs. */
export function RoutePriceEstimate({
  origin,
  destination,
  bare = true,
}: {
  origin?: string;
  destination?: string;
  bare?: boolean;
}) {
  const { t } = useTranslation(["shipment"]);
  const [size, setSize] = useState<ContainerSize>("forty_feet");
  const [count, setCount] = useState("1");
  const [weight, setWeight] = useState("");
  const [returning, setReturning] = useState(false);

  const o = toBackendLocation(origin);
  const d = toBackendLocation(destination);
  const countNum = Math.min(100, Math.max(1, parseInt(count, 10) || 1));
  const weightNum = parseFloat(weight);

  const params: PriceEstimateParams | null =
    o && d && o !== d
      ? {
          origin: o,
          destination: d,
          container_size: size,
          container_count: countNum,
          weights: weightNum > 0 ? [weightNum] : undefined,
          is_returning: returning,
        }
      : null;

  const { data, isLoading, error } = usePriceEstimate(params);

  return (
    <EstimateShell bare={bare} description={t("shipment:estimate.route_description")}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="space-y-1">
          <Label className="text-xs">{t("shipment:estimate.container_size")}</Label>
          <Select value={size} onValueChange={(v) => setSize(v as ContainerSize)}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="twenty_feet">20ft</SelectItem>
              <SelectItem value="forty_feet">40ft</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{t("shipment:estimate.container_count")}</Label>
          <Input
            className="h-9"
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">{t("shipment:estimate.weight_kg")}</Label>
          <Input
            className="h-9"
            type="number"
            min={0}
            placeholder={t("shipment:estimate.optional")}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </div>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <Checkbox checked={returning} onCheckedChange={(v) => setReturning(v === true)} />
          {t("shipment:estimate.returning")}
        </label>
      </div>

      {!params ? (
        <p className="text-sm text-muted-foreground">{t("shipment:estimate.pick_route_hint")}</p>
      ) : (
        <EstimateBody isLoading={isLoading} error={error} estimate={data} />
      )}

      <ContractRatesList origin={origin} destination={destination} compact />
      {params && (
        <p className="text-xs text-muted-foreground">{t("shipment:estimate.disclaimer")}</p>
      )}
    </EstimateShell>
  );
}
