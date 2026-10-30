"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { Invoice, InvoiceStatus } from "../../server/types/finance.types";
import { parseDateOnly, startOfToday } from "@/app/modules/operations/lib/format";

const VARIANT: Record<
  InvoiceStatus,
  "secondary" | "default" | "success" | "destructive"
> = {
  draft: "secondary",
  issued: "default",
  paid: "success",
  overdue: "destructive",
};

/** Overdue per backend status, or issued and past its due date (job not run yet). */
export function isInvoiceOverdue(
  invoice: Pick<Invoice, "status" | "due_date">,
): boolean {
  if (invoice.status === "overdue") return true;
  if (invoice.status !== "issued" || !invoice.due_date) return false;
  return parseDateOnly(invoice.due_date) < startOfToday();
}

export function InvoiceStatusBadge({
  invoice,
}: {
  invoice: Pick<Invoice, "status" | "due_date">;
}) {
  const { t } = useTranslation(["finance"]);
  const status: InvoiceStatus = isInvoiceOverdue(invoice)
    ? "overdue"
    : invoice.status;
  return (
    <Badge variant={VARIANT[status] ?? "secondary"}>
      {t(`finance:status.${status}`, { defaultValue: status })}
    </Badge>
  );
}
