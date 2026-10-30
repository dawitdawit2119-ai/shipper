"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileText, Loader2, ShieldCheck, ShieldPlus, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCancelInsurance,
  useDownloadQuotePdf,
  useInsuranceProducts,
  useInsuranceQuote,
  useOptInInsurance,
  useShipInsurance,
  useShipQuote,
} from "@/app/modules/shipment/server/hooks/use-ship-quote";
import { toNumber } from "@/app/modules/shipment/server/api/http";
import { formatDateLong } from "@/lib/format";
import { formatMoney } from "./format-money";

/* -------------------------------------------------------------------------- */
/* Insurance                                                                   */
/* -------------------------------------------------------------------------- */

export function ShipInsuranceSection({
  shipId,
  editable,
}: {
  shipId: number;
  /** Insurance can only be chosen / removed before the quote is accepted */
  editable: boolean;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const { data: products = [], isLoading: productsLoading } = useInsuranceProducts();
  const { data: insurance, isLoading: insuranceLoading } = useShipInsurance(shipId);
  const optIn = useOptInInsurance();
  const cancel = useCancelInsurance();

  const [productId, setProductId] = useState<number | null>(null);
  const [declared, setDeclared] = useState("");
  const declaredNum = parseFloat(declared) > 0 ? parseFloat(declared) : null;
  const selectedProductId = productId ?? products[0]?.id ?? null;
  const product = products.find((p) => p.id === selectedProductId);
  const { data: premiumQuote, isFetching: quoting, error: quoteError } = useInsuranceQuote(
    shipId,
    selectedProductId,
    declaredNum,
  );

  if (productsLoading || insuranceLoading) return <Skeleton className="h-16 w-full" />;

  const current = insurance && insurance.status !== "cancelled" ? insurance : null;

  if (current) {
    const currentProduct = products.find((p) => p.id === current.product_id);
    return (
      <div className="rounded-md border border-emerald-200 bg-emerald-50/60 dark:bg-emerald-950/20 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {currentProduct
              ? `${currentProduct.name} · ${currentProduct.insurer_name}`
              : t("shipment:insurance.title")}
          </p>
          <Badge variant={current.status === "active" ? "success" : "secondary"}>
            {t(`shipment:insurance.status.${current.status}`)}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-muted-foreground">{t("shipment:insurance.declared_value")}</span>
          <span className="text-right">{formatMoney(current.declared_value, current.currency)}</span>
          <span className="text-muted-foreground">
            {t("shipment:insurance.premium_rate", { rate: toNumber(current.rate_percent) })}
          </span>
          <span className="text-right font-semibold">
            {formatMoney(current.premium, current.currency)}
          </span>
          {current.policy_number && (
            <>
              <span className="text-muted-foreground">{t("shipment:insurance.policy_number")}</span>
              <span className="text-right font-mono">{current.policy_number}</span>
            </>
          )}
        </div>
        {editable && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate(shipId)}
          >
            {cancel.isPending ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <X className="h-4 w-4 mr-1.5" />
            )}
            {t("shipment:insurance.remove")}
          </Button>
        )}
      </div>
    );
  }

  if (!editable) {
    return <p className="text-sm text-muted-foreground">{t("shipment:insurance.none")}</p>;
  }

  if (products.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("shipment:insurance.no_products")}</p>;
  }

  return (
    <div className="space-y-3 rounded-md border p-3">
      <p className="flex items-center gap-2 text-sm font-medium">
        <ShieldPlus className="h-4 w-4 text-primary" />
        {t("shipment:insurance.offer_title")}
      </p>
      <p className="text-xs text-muted-foreground">{t("shipment:insurance.offer_hint")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">{t("shipment:insurance.product")}</Label>
          <Select
            value={selectedProductId ? String(selectedProductId) : undefined}
            onValueChange={(v) => setProductId(Number(v))}
          >
            <SelectTrigger className="h-9 w-full">
              <SelectValue placeholder={t("shipment:insurance.select_product")} />
            </SelectTrigger>
            <SelectContent>
              {products.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.name} · {p.insurer_name} ({toNumber(p.rate_percent)}%)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">
            {t("shipment:insurance.declared_value")} ({product?.currency ?? "ETB"})
          </Label>
          <Input
            className="h-9"
            type="number"
            min={1}
            value={declared}
            onChange={(e) => setDeclared(e.target.value)}
            placeholder={t("shipment:insurance.declared_value_placeholder")}
          />
        </div>
      </div>
      {product && (
        <p className="text-xs text-muted-foreground">
          {t("shipment:insurance.product_terms", {
            min: formatMoney(product.min_premium, product.currency, 0),
          })}
          {product.max_declared_value &&
            ` ${t("shipment:insurance.max_declared", {
              max: formatMoney(product.max_declared_value, product.currency, 0),
            })}`}
          {product.terms_url && (
            <>
              {" "}
              <a
                href={product.terms_url}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                {t("shipment:insurance.terms")}
              </a>
            </>
          )}
        </p>
      )}
      {declaredNum && (
        <div className="text-sm">
          {quoting ? (
            <span className="text-muted-foreground">{t("shipment:insurance.calculating")}</span>
          ) : quoteError ? (
            <span className="text-destructive">{quoteError.message}</span>
          ) : premiumQuote ? (
            <span>
              {t("shipment:insurance.premium")}:{" "}
              <span className="font-semibold">
                {formatMoney(premiumQuote.premium, premiumQuote.currency)}
              </span>
            </span>
          ) : null}
        </div>
      )}
      <Button
        type="button"
        size="sm"
        disabled={!declaredNum || !selectedProductId || !!quoteError || optIn.isPending}
        onClick={() =>
          selectedProductId &&
          declaredNum &&
          optIn.mutate({ shipId, productId: selectedProductId, declaredValue: declaredNum })
        }
      >
        {optIn.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
        {t("shipment:insurance.add")}
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Quote                                                                       */
/* -------------------------------------------------------------------------- */

/** Compact quote total (for accept confirmation dialogs). */
export function QuoteTotalSummary({ shipId }: { shipId: number }) {
  const { t } = useTranslation(["shipment"]);
  const { data: quote, isLoading } = useShipQuote(shipId);
  if (isLoading) return <Skeleton className="h-10 w-full" />;
  if (!quote) return null;
  const s = quote.snapshot;
  return (
    <div className="rounded-md border bg-muted/30 p-3 text-sm space-y-1">
      <div className="flex justify-between gap-2">
        <span className="text-muted-foreground">{t("shipment:quote.reference")}</span>
        <span className="font-mono text-xs">{quote.quote_reference}</span>
      </div>
      {toNumber(s.totals.insurance) > 0 && (
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t("shipment:quote.insurance")}</span>
          <span>{formatMoney(s.totals.insurance, s.currency)}</span>
        </div>
      )}
      <div className="flex justify-between gap-2 font-semibold">
        <span>{t("shipment:quote.total_all_items")}</span>
        <span>{formatMoney(s.totals.total, s.currency)}</span>
      </div>
      <p className="text-xs text-muted-foreground">{t("shipment:quote.accept_hash_hint")}</p>
    </div>
  );
}

export function ShipQuotePanel({
  shipId,
  trackingNumber,
  editable = true,
}: {
  shipId: number;
  trackingNumber?: string;
  editable?: boolean;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const { data: quote, isLoading, error } = useShipQuote(shipId, editable);
  const pdf = useDownloadQuotePdf();

  const s = quote?.snapshot;
  const cur = s?.currency ?? "ETB";

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-primary" />
              {t("shipment:quote.title")}
            </CardTitle>
            <CardDescription>
              {quote
                ? t("shipment:quote.valid_until", {
                    reference: quote.quote_reference,
                    date: formatDateLong(quote.valid_until),
                  })
                : t("shipment:quote.description")}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pdf.isPending || (!quote && editable)}
            onClick={() => pdf.mutate({ shipId, trackingNumber })}
          >
            {pdf.isPending ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-1.5" />
            )}
            {t("shipment:quote.download_pdf")}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {editable &&
          (isLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : error ? (
            <p className="text-sm text-muted-foreground">
              {t("shipment:quote.unavailable")} ({error.message})
            </p>
          ) : s ? (
            <div className="space-y-1.5 text-sm">
              {s.groups.map((g) => (
                <div key={g.transporter_id} className="flex justify-between gap-2">
                  <span className="text-muted-foreground">
                    {g.transporter_name ||
                      t("shipment:quotes.transporter", { id: g.transporter_id })}{" "}
                    ({t("shipment:quote.items_count", { count: g.items.length })})
                  </span>
                  <span>{formatMoney(g.subtotal, cur)}</span>
                </div>
              ))}
              <Separator className="my-2" />
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">{t("shipment:quote.freight")}</span>
                <span>{formatMoney(s.totals.freight, cur)}</span>
              </div>
              {toNumber(s.totals.returning_fees) > 0 && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{t("shipment:quote.returning_fees")}</span>
                  <span>{formatMoney(s.totals.returning_fees, cur)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">{t("shipment:quote.insurance")}</span>
                <span>{formatMoney(s.totals.insurance, cur)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">
                  {t("shipment:quote.vat", { rate: Math.round(toNumber(s.freight_vat_rate) * 100) })}
                </span>
                <span>{formatMoney(s.totals.vat, cur)}</span>
              </div>
              <div className="flex justify-between gap-2 text-base font-bold">
                <span>{t("shipment:quote.total")}</span>
                <span>{formatMoney(s.totals.total, cur)}</span>
              </div>
              {s.payment_terms && s.payment_terms.credit_days > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t("shipment:quote.credit_terms", { days: s.payment_terms.credit_days })}
                </p>
              )}
              <p className="text-xs text-muted-foreground">{t("shipment:quote.partial_accept_hint")}</p>
            </div>
          ) : null)}

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("shipment:insurance.title")}</p>
          <ShipInsuranceSection shipId={shipId} editable={editable} />
        </div>
      </CardContent>
    </Card>
  );
}
