"use client";

import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRejectedShipItems } from "@/app/modules/shipment/server/hooks/use-rejected-ship-items";
import type { ShipItem } from "@/lib/zod/shipment.schema";
import {
  XCircle,
  Package,
  Info,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";

const formatPrice = (value: number): string => {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export function RejectedShipItemsTable() {
  const { t } = useTranslation(["shipment", "common"]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const { data, isLoading, error } = useRejectedShipItems({
    page,
    per_page: perPage,
  });

  const [containersModalOpen, setContainersModalOpen] = useState(false);
  const [selectedShipItem, setSelectedShipItem] = useState<ShipItem | null>(
    null,
  );

  const rejectedItems = data?.items ?? [];

  const hasReturningContainers = (item: ShipItem): boolean =>
    item.containers?.some((c) => c.is_returning === true) ?? false;

  const handleOpenContainersModal = (item: ShipItem) => {
    setSelectedShipItem(item);
    setContainersModalOpen(true);
  };

  const selectedContainers = selectedShipItem?.containers ?? [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            {t("shipment:rejected_tab.title")}
          </CardTitle>
          <CardDescription>
            {t("shipment:rejected_tab.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            {t("shipment:rejected_tab.title")}
          </CardTitle>
          <CardDescription>
            {t("shipment:rejected_tab.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {t("shipment:rejected_tab.error_loading")}{" "}
            {error instanceof Error
              ? error.message
              : t("common:errors.unknown")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (rejectedItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            {t("shipment:rejected_tab.title")}
          </CardTitle>
          <CardDescription>
            {t("shipment:rejected_tab.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            {t("shipment:rejected_tab.no_items")}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5" />
            {t("shipment:rejected_tab.title")}
          </CardTitle>
          <CardDescription>
            {t("shipment:rejected_tab.items_count", {
              count: data?.total ?? rejectedItems.length,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("shipment:rejected_tab.shipment")}</TableHead>
                  <TableHead>
                    {t("shipment:rejected_tab.transporter")}
                  </TableHead>
                  <TableHead>
                    {t("shipment:priced.num_containers")}
                  </TableHead>
                  <TableHead>{t("shipment:priced.return_status")}</TableHead>
                  <TableHead className="text-right">
                    {t("shipment:priced.total_price")}
                  </TableHead>
                  <TableHead>{t("common:labels.currency")}</TableHead>
                  <TableHead className="text-right">
                    {t("common:labels.status")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rejectedItems.map((item: ShipItem) => {
                  const containerCount = Array.isArray(item.containers)
                    ? item.containers.length
                    : 0;
                  const price = Number(item.computed_price) || 0;
                  const currency = item.currency || "ETB";
                  const hasReturning = hasReturningContainers(item);
                  const transporterName =
                    (item as Record<string, unknown>).transporter_name as
                      | string
                      | undefined;

                  return (
                    <TableRow key={`rejected-${item.id}`} className="opacity-75">
                      <TableCell>
                        <span className="text-sm font-mono text-muted-foreground">
                          #{item.ship_id}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm font-medium">
                          {transporterName || `#${item.transporter_id}`}
                        </span>
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handleOpenContainersModal(item)}
                          className="text-sm font-medium text-primary hover:underline cursor-pointer"
                        >
                          {containerCount} container
                          {containerCount !== 1 ? "s" : ""}
                        </button>
                      </TableCell>
                      <TableCell>
                        {hasReturning ? (
                          <div className="flex items-center gap-1.5">
                            <Badge
                              variant="secondary"
                              className="w-fit text-xs"
                            >
                              {t("common:status.returning")}
                            </Badge>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent
                                  side="left"
                                  className="max-w-xs"
                                >
                                  <p className="text-sm">
                                    {t("shipment:priced.returning_fee")}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        ) : (
                          <Badge variant="outline" className="w-fit text-xs">
                            {t("common:status.one_way")}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="font-semibold line-through text-muted-foreground">
                          {formatPrice(price)}
                        </span>
                      </TableCell>
                      <TableCell>{currency}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="destructive"
                          className="gap-1 text-xs"
                        >
                          <XCircle className="h-3 w-3" />
                          {t("common:status.rejected")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {data && data.pages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t mt-4">
              <div className="flex items-center gap-2">
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {t("common:pagination.showing_results", {
                    from: (page - 1) * perPage + 1,
                    to: Math.min(page * perPage, data.total),
                    total: data.total,
                  })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setPage(1)}
                    disabled={page === 1 || isLoading}
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1 || isLoading}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-1 px-2">
                    <span className="text-xs sm:text-sm text-muted-foreground">
                      {t("common:pagination.page_of", {
                        page,
                        totalPages: data.pages || 1,
                      })}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= data.pages || isLoading}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setPage(data.pages)}
                    disabled={page >= data.pages || isLoading}
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
                <Select
                  value={perPage.toString()}
                  onValueChange={(value) => {
                    setPerPage(Number(value));
                    setPage(1);
                  }}
                  disabled={isLoading}
                >
                  <SelectTrigger className="h-8 text-xs sm:text-sm w-[70px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Containers Detail Modal */}
      <Dialog open={containersModalOpen} onOpenChange={setContainersModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("shipment:priced.container_details")}</DialogTitle>
            <DialogDescription>
              {selectedShipItem && (
                <>
                  {t("shipment:priced.showing_containers", {
                    count: selectedContainers.length,
                  })}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedShipItem && (
              <div className="space-y-4">
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          {t("shipment:priced.container_number")}
                        </TableHead>
                        <TableHead>{t("common:labels.size")}</TableHead>
                        <TableHead>{t("common:labels.type")}</TableHead>
                        <TableHead>{t("common:labels.weight")}</TableHead>
                        <TableHead>
                          {t("shipment:priced.return_status")}
                        </TableHead>
                        <TableHead>{t("common:labels.status")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedContainers.map((container, index) => (
                        <TableRow key={container.id || index}>
                          <TableCell className="font-medium">
                            {container.container_number || "-"}
                          </TableCell>
                          <TableCell>
                            {container.container_size === "twenty_feet"
                              ? "20ft"
                              : container.container_size === "forty_feet"
                              ? "40ft"
                              : container.container_size || "-"}
                          </TableCell>
                          <TableCell>
                            {container.container_type
                              ? container.container_type
                                  .charAt(0)
                                  .toUpperCase() +
                                container.container_type.slice(1)
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {container.gross_weight
                              ? `${container.gross_weight} ${
                                  container.gross_weight_unit || "kg"
                                }`
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {container.is_returning ? (
                              <Badge
                                variant="secondary"
                                className="w-fit text-xs"
                              >
                                {t("common:status.returning")}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="w-fit text-xs"
                              >
                                {t("common:status.one_way")}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="w-fit text-xs">
                              {container.status || t("common:na")}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setContainersModalOpen(false)}
            >
              {t("common:buttons.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
