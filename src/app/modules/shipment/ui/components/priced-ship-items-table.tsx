"use client";

import React, { useState, useEffect, useMemo } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useShipperShipItems } from "@/app/modules/shipment/server/hooks/use-transporter-shipments";
import { useAcceptShip } from "@/app/modules/shipment/server/hooks/use-accept-ship";
import { isActiveShipStatus } from "@/app/modules/shipment/server/types/ship-status";
import { ShipQuotePanel, QuoteTotalSummary } from "./ship-quote-panel";
import { useShipments } from "@/app/modules/shipment/server/hooks/use-shipments";
import { useRejectedShipItems } from "@/app/modules/shipment/server/hooks/use-rejected-ship-items";
import {
  Package,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  Info,
  XCircle,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ShipperShipItemsItem, ShipItem } from "@/lib/zod/shipment.schema";
import type { Container } from "@/lib/zod/container.schema";
import { UploadedDocsCell } from "./uploaded-docs-cell";
import { useTranslation } from "react-i18next";

interface PricedShipItemsTableProps {
  activeShipmentId: number | null;
}

const formatPrice = (value: number): string => {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export function PricedShipItemsTable({
  activeShipmentId,
}: PricedShipItemsTableProps) {
  const { t } = useTranslation(["shipment", "common"]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const { data, isLoading, error } = useShipperShipItems({
    page,
    per_page: perPage,
    ship_id: activeShipmentId || undefined,
  });
  const { data: shipmentsData } = useShipments();
  const { mutate: acceptShip, isPending: isAccepting } = useAcceptShip();
  const [selectedShipItemIds, setSelectedShipItemIds] = useState<Set<number>>(
    new Set(),
  );
  const [acceptDialogOpen, setAcceptDialogOpen] = useState(false);
  const [containersModalOpen, setContainersModalOpen] = useState(false);
  const [selectedShipItem, setSelectedShipItem] = useState<ShipItem | null>(
    null,
  );
  const [acceptedShipIds, setAcceptedShipIds] = useState<Set<number>>(
    new Set(),
  );
  const [rejectedOpen, setRejectedOpen] = useState(true);

  const { data: rejectedData } = useRejectedShipItems({
    page: 1,
    per_page: 100,
    ship_id: activeShipmentId || undefined,
  });
  const rejectedItems = rejectedData?.items ?? [];

  const acceptedShipmentIds = new Set(
    shipmentsData?.items
      .filter((shipment) => isActiveShipStatus(shipment.status) || shipment.status === "completed")
      .map((shipment) => shipment.id) || [],
  );

  useEffect(() => {
    setSelectedShipItemIds(new Set());
  }, [activeShipmentId]);

  const transporterGroups = useMemo(() => data?.items || [], [data?.items]);

  // Flatten: one row per ship item instead of one row per transporter
  const flatShipItems = useMemo(() => {
    const items: ShipItem[] = [];
    transporterGroups.forEach((group: ShipperShipItemsItem) => {
      if (
        !activeShipmentId ||
        group.ship_items.some((si) => si.ship_id === activeShipmentId)
      ) {
        group.ship_items.forEach((si: ShipItem) => {
          if (!activeShipmentId || si.ship_id === activeShipmentId) {
            items.push(si);
          }
        });
      }
    });
    return items;
  }, [transporterGroups, activeShipmentId]);

  const isShipmentAccepted =
    acceptedShipIds.has(activeShipmentId ?? 0) ||
    acceptedShipmentIds.has(activeShipmentId ?? 0);

  const hasReturningContainers = (item: ShipItem): boolean => {
    return (
      item.containers?.some(
        (container: Container) => container.is_returning === true,
      ) ?? false
    );
  };

  const handleOpenContainersModal = (item: ShipItem) => {
    setSelectedShipItem(item);
    setContainersModalOpen(true);
  };

  const handleToggleSelect = (shipItemId: number) => {
    setSelectedShipItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(shipItemId)) {
        next.delete(shipItemId);
      } else {
        next.add(shipItemId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (isShipmentAccepted) return;
    if (selectedShipItemIds.size === flatShipItems.length) {
      setSelectedShipItemIds(new Set());
    } else {
      setSelectedShipItemIds(new Set(flatShipItems.map((si) => si.id)));
    }
  };

  const handleAcceptSelected = () => {
    if (selectedShipItemIds.size > 0) {
      setAcceptDialogOpen(true);
    }
  };

  const confirmAccept = () => {
    if (selectedShipItemIds.size > 0 && activeShipmentId) {
      const shipItemIds = Array.from(selectedShipItemIds);

      setAcceptDialogOpen(false);
      setAcceptedShipIds((prev) => new Set(prev).add(activeShipmentId));

      const selectedIdsBackup = new Set(selectedShipItemIds);
      setSelectedShipItemIds(new Set());

      acceptShip(
        {
          shipId: activeShipmentId,
          shipItemIds,
        },
        {
          onError: () => {
            setAcceptDialogOpen(true);
            setSelectedShipItemIds(selectedIdsBackup);
            setAcceptedShipIds((prev) => {
              const newSet = new Set(prev);
              newSet.delete(activeShipmentId);
              return newSet;
            });
          },
        },
      );
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {t("shipment:priced.title")}
          </CardTitle>
          <CardDescription>{t("shipment:priced.subtitle")}</CardDescription>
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
            <Package className="h-5 w-5" />
            {t("shipment:priced.title")}
          </CardTitle>
          <CardDescription>{t("shipment:priced.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {t("shipment:priced.error_loading")}{" "}
            {error instanceof Error
              ? error.message
              : t("common:errors.unknown")}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (flatShipItems.length === 0 && rejectedItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {t("shipment:priced.title")}
          </CardTitle>
          <CardDescription>{t("shipment:priced.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            {t("shipment:priced.no_available")}
          </p>
        </CardContent>
      </Card>
    );
  }

  const selectedContainers = selectedShipItem?.containers ?? [];
  const activeShipment = shipmentsData?.items.find((s) => s.id === activeShipmentId);

  return (
    <>
      {activeShipmentId && !isShipmentAccepted && (
        <div className="mb-4">
          <ShipQuotePanel
            shipId={activeShipmentId}
            trackingNumber={activeShipment?.tracking_number}
          />
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {t("shipment:priced.quotes_title")}
          </CardTitle>
          <CardDescription>
            {t("shipment:priced.quotes_for", {
              count: flatShipItems.length,
              id: activeShipmentId,
            })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">
                    <Checkbox
                      checked={
                        selectedShipItemIds.size > 0 &&
                        selectedShipItemIds.size === flatShipItems.length
                      }
                      onCheckedChange={handleSelectAll}
                      disabled={isShipmentAccepted}
                    />
                  </TableHead>
                  <TableHead>{t("shipment:priced.num_containers")}</TableHead>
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
                {flatShipItems.map((item: ShipItem) => {
                  const containerCount = Array.isArray(item.containers)
                    ? item.containers.length
                    : 0;
                  const price = Number(item.computed_price) || 0;
                  const currency = item.currency || "ETB";
                  const hasReturning = hasReturningContainers(item);
                  const isSelected = selectedShipItemIds.has(item.id);

                  return (
                    <TableRow key={`ship-item-${item.id}`}>
                      <TableCell>
                        {isShipmentAccepted ? (
                          <Checkbox checked={false} disabled />
                        ) : (
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleSelect(item.id)}
                          />
                        )}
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
                        <span className="font-semibold">
                          {formatPrice(price)}
                        </span>
                      </TableCell>

                      <TableCell>{currency}</TableCell>

                      <TableCell className="text-right">
                        {isShipmentAccepted ? (
                          <Badge variant="secondary" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            {t("common:status.accepted")}
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            {t("common:status.pending")}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {selectedShipItemIds.size > 0 && (
            <div className="flex justify-end mt-4">
              <Button
                onClick={handleAcceptSelected}
                disabled={isAccepting}
                className="gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                {t("shipment:priced.accept_selected", {
                  count: selectedShipItemIds.size,
                })}
              </Button>
            </div>
          )}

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

      {/* Rejected Quotes Section */}
      {rejectedItems.length > 0 && (
        <Card className="mt-4 border-dashed">
          <button
            type="button"
            onClick={() => setRejectedOpen((prev) => !prev)}
            className="w-full text-left"
          >
            <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="text-base">
                      {t("shipment:rejected.title")}
                    </CardTitle>
                    <CardDescription>
                      {t("shipment:rejected.subtitle", {
                        count: rejectedItems.length,
                      })}
                    </CardDescription>
                  </div>
                </div>
                <ChevronDown
                  className={`h-5 w-5 text-muted-foreground transition-transform ${
                    rejectedOpen ? "rotate-180" : ""
                  }`}
                />
              </div>
            </CardHeader>
          </button>
          {rejectedOpen && (
            <CardContent className="pt-0">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        {t("shipment:priced.num_containers")}
                      </TableHead>
                      <TableHead>
                        {t("shipment:priced.return_status")}
                      </TableHead>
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

                      return (
                        <TableRow
                          key={`rejected-${item.id}`}
                          className="opacity-60"
                        >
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
            </CardContent>
          )}
        </Card>
      )}

      {/* Accept Confirmation Dialog */}
      <Dialog open={acceptDialogOpen} onOpenChange={setAcceptDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("shipment:priced.accept_dialog_title")}
            </DialogTitle>
            <DialogDescription>
              {t("shipment:priced.accept_dialog_message", {
                count: selectedShipItemIds.size,
              })}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <p className="text-sm text-muted-foreground">
              {t("shipment:priced.accept_dialog_detail", {
                id: activeShipmentId,
              })}
            </p>
            {activeShipmentId && <QuoteTotalSummary shipId={activeShipmentId} />}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAcceptDialogOpen(false);
              }}
              disabled={isAccepting}
            >
              {t("common:buttons.cancel")}
            </Button>
            <Button
              onClick={confirmAccept}
              disabled={isAccepting}
              className="gap-2"
            >
              {isAccepting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                  {t("shipment:priced.accepting")}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {t("shipment:priced.accept_quote")}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                        <TableHead>{t("common:labels.documents")}</TableHead>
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
                          <TableCell>
                            <UploadedDocsCell
                              shipItems={[{ id: selectedShipItem.id }]}
                              containerId={container.id}
                            />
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
