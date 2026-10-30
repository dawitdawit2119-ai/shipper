"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Receipt } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useInvoices } from "../../server/hooks/use-finance";
import {
  INVOICE_STATUSES,
  type InvoiceStatus,
} from "../../server/types/finance.types";
import { CreditTermsCard } from "../components/credit-terms-card";
import { InvoicesList } from "../components/invoices-list";
import {
  EmptyBlock,
  ErrorBlock,
  LoadingBlock,
} from "@/app/modules/operations/ui/components/common/state-blocks";

type StatusFilter = "all" | InvoiceStatus;
const PER_PAGE = 20;

export function FinanceView() {
  const { t } = useTranslation(["finance"]);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, error, refetch, isFetching } = useInvoices({
    page,
    per_page: PER_PAGE,
    status: status === "all" ? undefined : status,
  });

  const invoices = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {t("finance:page.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("finance:page.subtitle")}
        </p>
      </div>

      <CreditTermsCard />

      <Card>
        <CardHeader className="gap-3 pb-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="h-5 w-5 text-primary" />
              {t("finance:invoices.title")}
            </CardTitle>
            <CardDescription>{t("finance:invoices.description")}</CardDescription>
          </div>
          <Tabs
            value={status}
            onValueChange={(v) => {
              setStatus(v as StatusFilter);
              setPage(1);
            }}
          >
            <div className="-mx-1 overflow-x-auto px-1 pb-1">
              <TabsList>
                <TabsTrigger value="all">{t("finance:status.all")}</TabsTrigger>
                {INVOICE_STATUSES.map((s) => (
                  <TabsTrigger key={s} value={s}>
                    {t(`finance:status.${s}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>
        </CardHeader>
        <CardContent className={isFetching && !isLoading ? "opacity-70" : ""}>
          {isLoading && <LoadingBlock rows={5} />}
          {error && !isLoading && (
            <ErrorBlock error={error} onRetry={() => refetch()} />
          )}
          {!isLoading && !error && invoices.length === 0 && (
            <EmptyBlock
              icon={<Receipt className="h-8 w-8" />}
              title={t("finance:invoices.empty_title")}
              description={
                status === "all"
                  ? t("finance:invoices.empty_description")
                  : t("finance:invoices.empty_filtered")
              }
            />
          )}
          {!isLoading && !error && invoices.length > 0 && data && (
            <InvoicesList
              invoices={invoices}
              page={data.page}
              pages={data.pages}
              total={data.total}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
