"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CalendarClock, CreditCard, Landmark, Wallet } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreditTerms } from "../../server/hooks/use-finance";
import { formatMoney, toNumber } from "@/app/modules/operations/lib/format";
import { ErrorBlock } from "@/app/modules/operations/ui/components/common/state-blocks";
import { cn } from "@/lib/utils";

function Stat({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "warning";
}) {
  return (
    <div className="flex items-start gap-3 rounded-md border p-3">
      <div className="mt-0.5 text-primary">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className={cn(
            "font-semibold break-words",
            tone === "warning" && "text-amber-600",
          )}
        >
          {value}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

export function CreditTermsCard({ currency = "ETB" }: { currency?: string }) {
  const { t } = useTranslation(["finance"]);
  const { data, isLoading, error, refetch } = useCreditTerms();

  const limit = data?.credit_limit;
  const available = data?.available_credit;
  const lowCredit =
    limit !== null &&
    limit !== undefined &&
    available !== null &&
    available !== undefined &&
    toNumber(limit) > 0 &&
    toNumber(available) / toNumber(limit) < 0.2;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CreditCard className="h-5 w-5 text-primary" />
          {t("finance:credit.title")}
        </CardTitle>
        <CardDescription>{t("finance:credit.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        )}
        {error && !isLoading && (
          <ErrorBlock error={error} onRetry={() => refetch()} />
        )}
        {data && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              icon={<CalendarClock className="h-4 w-4" />}
              label={t("finance:credit.credit_days")}
              value={
                data.credit_days > 0
                  ? t("finance:credit.days", { count: data.credit_days })
                  : t("finance:credit.due_on_issue")
              }
            />
            <Stat
              icon={<Landmark className="h-4 w-4" />}
              label={t("finance:credit.billing_cycle")}
              value={t(`finance:billing_cycle.${data.billing_cycle}`, {
                defaultValue: data.billing_cycle,
              })}
            />
            <Stat
              icon={<CreditCard className="h-4 w-4" />}
              label={t("finance:credit.credit_limit")}
              value={
                limit === null || limit === undefined
                  ? t("finance:credit.no_limit")
                  : formatMoney(limit, currency)
              }
            />
            <Stat
              icon={<Wallet className="h-4 w-4" />}
              label={t("finance:credit.outstanding")}
              value={formatMoney(data.outstanding, currency)}
              hint={
                available === null || available === undefined
                  ? undefined
                  : t("finance:credit.available", {
                      amount: formatMoney(available, currency),
                    })
              }
              tone={lowCredit ? "warning" : undefined}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
