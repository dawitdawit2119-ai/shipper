"use client";

import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { InvoiceDetailView } from "@/app/modules/finance/ui/views/invoice-detail-view";

export default function InvoiceDetailClient() {
  const { t } = useTranslation(["finance"]);
  const searchParams = useSearchParams();
  const id = Number(searchParams?.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    return (
      <div className="p-6">
        <p className="text-destructive">{t("finance:invoice.invalid_id")}</p>
      </div>
    );
  }
  return <InvoiceDetailView invoiceId={id} />;
}
