"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Invoice } from "../../server/types/finance.types";
import { InvoiceStatusBadge, isInvoiceOverdue } from "./invoice-status-badge";
import { fmtDate, formatMoney } from "@/app/modules/operations/lib/format";
import { invoiceHref } from "../../lib/routes";


function DueDate({ invoice }: { invoice: Invoice }) {
  const overdue = isInvoiceOverdue(invoice);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1",
        overdue && "font-medium text-destructive",
      )}
    >
      {overdue && <AlertTriangle className="h-3.5 w-3.5" />}
      {fmtDate(invoice.due_date)}
    </span>
  );
}

export function InvoicesList({
  invoices,
  page,
  pages,
  total,
  onPageChange,
}: {
  invoices: Invoice[];
  page: number;
  pages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const { t } = useTranslation(["finance"]);
  const invoiceLabel = (inv: Invoice) =>
    inv.invoice_number || t("finance:invoice.draft_label", { id: inv.id });

  return (
    <div className="space-y-3">
      {/* Desktop / tablet */}
      <div className="hidden md:block rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("finance:invoice.number")}</TableHead>
              <TableHead>{t("finance:invoice.status")}</TableHead>
              <TableHead>{t("finance:invoice.issued")}</TableHead>
              <TableHead>{t("finance:invoice.due_date")}</TableHead>
              <TableHead className="text-right">
                {t("finance:invoice.subtotal")}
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
            {invoices.map((inv) => (
              <TableRow
                key={inv.id}
                className={cn(isInvoiceOverdue(inv) && "bg-destructive/5")}
              >
                <TableCell className="font-medium">
                  <Link
                    href={invoiceHref(inv.id)}
                    className="text-primary hover:underline"
                  >
                    {invoiceLabel(inv)}
                  </Link>
                </TableCell>
                <TableCell>
                  <InvoiceStatusBadge invoice={inv} />
                </TableCell>
                <TableCell>{fmtDate(inv.issued_at)}</TableCell>
                <TableCell>
                  <DueDate invoice={inv} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(inv.subtotal, inv.currency)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(inv.vat, inv.currency)}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatMoney(inv.amount, inv.currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Phone */}
      <div className="space-y-2 md:hidden">
        {invoices.map((inv) => (
          <Link
            key={inv.id}
            href={invoiceHref(inv.id)}
            className={cn(
              "block rounded-md border p-3 active:bg-muted/50",
              isInvoiceOverdue(inv) && "border-destructive/40 bg-destructive/5",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">{invoiceLabel(inv)}</span>
              </span>
              <InvoiceStatusBadge invoice={inv} />
            </div>
            <div className="mt-2 flex items-end justify-between gap-2 text-sm">
              <div className="text-muted-foreground">
                <span>{t("finance:invoice.due_date")}: </span>
                <DueDate invoice={inv} />
              </div>
              <span className="font-semibold tabular-nums">
                {formatMoney(inv.amount, inv.currency)}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            {t("finance:pagination.summary", { page, pages, total })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label={t("finance:pagination.previous")}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
              aria-label={t("finance:pagination.next")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
