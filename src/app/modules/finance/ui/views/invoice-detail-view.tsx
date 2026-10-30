"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Loader2,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { useDownloadInvoicePdf, useInvoice } from "../../server/hooks/use-finance";
import type { InvoiceDetail } from "../../server/types/finance.types";
import {
  InvoiceStatusBadge,
  isInvoiceOverdue,
} from "../components/invoice-status-badge";
import { FINANCE_PATH, shipmentHref } from "../../lib/routes";
import {
  fmtDate,
  fmtDateTime,
  formatMoney,
} from "@/app/modules/operations/lib/format";
import {
  ErrorBlock,
  LoadingBlock,
} from "@/app/modules/operations/ui/components/common/state-blocks";

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{value}</dd>
    </div>
  );
}

export function InvoiceDetailView({ invoiceId }: { invoiceId: number }) {
  const { t } = useTranslation(["finance"]);
  const { data, isLoading, error, refetch } = useInvoice(invoiceId);
  const download = useDownloadInvoicePdf();

  const onDownload = (inv: InvoiceDetail) => {
    download.mutate(
      { id: inv.id, invoiceNumber: inv.invoice_number },
      {
        onError: (e) =>
          toast.error(t("finance:invoice.download_failed"), {
            description: e instanceof Error ? e.message : undefined,
          }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link href={FINANCE_PATH}>
          <ArrowLeft className="h-4 w-4" />
          {t("finance:invoice.back")}
        </Link>
      </Button>

      {isLoading && <LoadingBlock rows={4} />}
      {error && !isLoading && (
        <ErrorBlock error={error} onRetry={() => refetch()} />
      )}

      {data && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight">
                <Receipt className="h-6 w-6 text-primary" />
                <span className="break-all">
                  {data.invoice_number ||
                    t("finance:invoice.draft_label", { id: data.id })}
                </span>
                <InvoiceStatusBadge invoice={data} />
              </h1>
              <p className="text-sm text-muted-foreground">
                {data.billing_cycle === "monthly" && data.period_start
                  ? t("finance:invoice.period", {
                      start: fmtDate(data.period_start),
                      end: fmtDate(data.period_end),
                    })
                  : t(`finance:billing_cycle.${data.billing_cycle}`)}
              </p>
            </div>
            <Button
              onClick={() => onDownload(data)}
              disabled={download.isPending}
              className="w-full sm:w-auto"
            >
              {download.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {t("finance:invoice.download_pdf")}
            </Button>
          </div>

          {isInvoiceOverdue(data) && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {t("finance:invoice.overdue_notice", {
                  date: fmtDate(data.due_date),
                })}
              </span>
            </div>
          )}

          <Card>
            <CardContent className="pt-6">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                <Field
                  label={t("finance:invoice.issued")}
                  value={fmtDate(data.issued_at)}
                />
                <Field
                  label={t("finance:invoice.due_date")}
                  value={fmtDate(data.due_date)}
                />
                <Field
                  label={t("finance:invoice.credit_days")}
                  value={t("finance:credit.days", { count: data.credit_days })}
                />
                <Field
                  label={t("finance:invoice.paid_at")}
                  value={fmtDateTime(data.paid_at)}
                />
                <Field
                  label={t("finance:invoice.reference")}
                  value={data.reference || "—"}
                />
                <Field
                  label={t("finance:invoice.currency")}
                  value={data.currency}
                />
              </dl>
              <Separator className="my-4" />
              <dl className="ml-auto grid max-w-xs grid-cols-2 gap-y-1 text-sm">
                <dt className="text-muted-foreground">
                  {t("finance:invoice.subtotal")}
                </dt>
                <dd className="text-right tabular-nums">
                  {formatMoney(data.subtotal, data.currency)}
                </dd>
                <dt className="text-muted-foreground">
                  {t("finance:invoice.vat")}
                </dt>
                <dd className="text-right tabular-nums">
                  {formatMoney(data.vat, data.currency)}
                </dd>
                <dt className="font-semibold">{t("finance:invoice.total")}</dt>
                <dd className="text-right text-base font-bold tabular-nums">
                  {formatMoney(data.amount, data.currency)}
                </dd>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {t("finance:lines.title")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.lines.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {t("finance:lines.empty")}
                </p>
              ) : (
                <>
                  <div className="hidden md:block rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t("finance:lines.type")}</TableHead>
                          <TableHead>{t("finance:lines.description")}</TableHead>
                          <TableHead>{t("finance:lines.shipment")}</TableHead>
                          <TableHead className="text-right">
                            {t("finance:lines.amount")}
                          </TableHead>
                          <TableHead className="text-right">
                            {t("finance:invoice.vat")}
                          </TableHead>
                          <TableHead className="text-right">
                            {t("finance:invoice.total")}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.lines.map((line) => (
                          <TableRow key={line.id}>
                            <TableCell>
                              {t(`finance:line_type.${line.line_type}`, {
                                defaultValue: line.line_type,
                              })}
                            </TableCell>
                            <TableCell className="max-w-xs whitespace-normal">
                              {line.description}
                            </TableCell>
                            <TableCell>
                              <Link
                                href={shipmentHref(line.ship_id)}
                                className="text-primary hover:underline"
                              >
                                {t("finance:lines.shipment_ref", {
                                  id: line.ship_id,
                                })}
                              </Link>
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatMoney(line.amount, data.currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatMoney(line.vat, data.currency)}
                            </TableCell>
                            <TableCell className="text-right font-medium tabular-nums">
                              {formatMoney(line.total, data.currency)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter>
                        <TableRow>
                          <TableCell colSpan={5} className="text-right">
                            {t("finance:invoice.total")}
                          </TableCell>
                          <TableCell className="text-right font-bold tabular-nums">
                            {formatMoney(data.amount, data.currency)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>

                  <div className="space-y-2 md:hidden">
                    {data.lines.map((line) => (
                      <div key={line.id} className="rounded-md border p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium">
                            {t(`finance:line_type.${line.line_type}`, {
                              defaultValue: line.line_type,
                            })}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatMoney(line.total, data.currency)}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {line.description}
                        </p>
                        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                          <Link
                            href={shipmentHref(line.ship_id)}
                            className="text-primary hover:underline"
                          >
                            {t("finance:lines.shipment_ref", {
                              id: line.ship_id,
                            })}
                          </Link>
                          <span className="tabular-nums">
                            {formatMoney(line.amount, data.currency)} +{" "}
                            {t("finance:invoice.vat")}{" "}
                            {formatMoney(line.vat, data.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
