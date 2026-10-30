"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Archive, FileText, FolderOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  useDownloadShipVault,
  useShipVault,
} from "../../../server/hooks/use-operations";
import type { VaultEntry } from "../../../server/types/operations.types";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "../common/state-blocks";
import { humanize } from "../../../lib/format";

/**
 * Every document of one shipment, as it will appear inside the ZIP,
 * grouped by category, with a "Download all (ZIP)" button.
 */
export function ShipDocumentVaultCard({
  shipId,
  className,
}: {
  shipId: number;
  className?: string;
}) {
  const { t } = useTranslation(["operations"]);
  const { data, isLoading, error, refetch } = useShipVault(shipId);
  const download = useDownloadShipVault();

  const groups = useMemo(() => {
    const map = new Map<string, VaultEntry[]>();
    for (const item of data?.items ?? []) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [data]);

  const onDownload = () => {
    download.mutate(
      { shipId, trackingNumber: data?.tracking_number },
      {
        onError: (e) =>
          toast.error(t("operations:documents.download_failed"), {
            description: e instanceof Error ? e.message : undefined,
          }),
      },
    );
  };

  const total = data?.total ?? 0;

  return (
    <Card className={className}>
      <CardHeader className="gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <FolderOpen className="h-5 w-5 text-primary" />
            {t("operations:documents.title")}
          </CardTitle>
          <CardDescription>
            {data
              ? t("operations:documents.count", { count: total })
              : t("operations:documents.description")}
          </CardDescription>
        </div>
        <Button
          onClick={onDownload}
          disabled={!data || total === 0 || download.isPending}
          className="w-full sm:w-auto"
        >
          {download.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Archive className="h-4 w-4" />
          )}
          {download.isPending
            ? t("operations:documents.preparing")
            : t("operations:documents.download_all")}
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading && <LoadingBlock rows={3} />}
        {error && !isLoading && (
          <ErrorBlock error={error} onRetry={() => refetch()} />
        )}
        {data && total === 0 && (
          <EmptyBlock
            icon={<FolderOpen className="h-8 w-8" />}
            title={t("operations:documents.empty_title")}
            description={t("operations:documents.empty_description")}
          />
        )}
        {data && total > 0 && (
          <div className="space-y-4">
            {groups.map(([category, items]) => (
              <section key={category}>
                <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  {t(`operations:documents.category.${category}`, {
                    defaultValue: humanize(category),
                  })}
                  <Badge variant="secondary">{items.length}</Badge>
                </h4>
                <ul className="divide-y rounded-md border">
                  {items.map((item) => (
                    <li
                      key={`${item.category}-${item.document_id}-${item.file}`}
                      className="flex items-center gap-3 px-3 py-2"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {t(`operations:documents.type.${item.document_type}`, {
                            defaultValue: humanize(item.document_type),
                          })}
                        </p>
                        <p className="truncate text-xs text-muted-foreground" title={item.file}>
                          {item.file}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
