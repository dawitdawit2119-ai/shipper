"use client";

import { useTranslation } from "react-i18next";
import { Landmark } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useShipCustoms } from "../../../server/hooks/use-operations";
import { CustomsDeclarationCard } from "./customs-declaration-card";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "../common/state-blocks";

/**
 * Read-only customs clearance status of one shipment
 * (declarations, duty, status history, customs documents).
 */
export function ShipCustomsCard({
  shipId,
  className,
}: {
  shipId: number;
  className?: string;
}) {
  const { t } = useTranslation(["operations"]);
  const { data, isLoading, error, refetch } = useShipCustoms(shipId);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Landmark className="h-5 w-5 text-primary" />
          {t("operations:customs.title")}
        </CardTitle>
        <CardDescription>{t("operations:customs.description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <LoadingBlock rows={2} />}
        {error && !isLoading && (
          <ErrorBlock error={error} onRetry={() => refetch()} />
        )}
        {data && data.length === 0 && (
          <EmptyBlock
            icon={<Landmark className="h-8 w-8" />}
            title={t("operations:customs.empty_title")}
            description={t("operations:customs.empty_description")}
          />
        )}
        {data?.map((d) => (
          <CustomsDeclarationCard key={d.id} declaration={d} />
        ))}
      </CardContent>
    </Card>
  );
}
