"use client";

import { useState, useRef, useEffect } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  CreditCard,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useUploadProofOfPayment } from "@/app/modules/shipment/server/hooks/use-upload-proof-of-payment";
import type { ShipItem } from "@/lib/zod/shipment.schema";
import { useTranslation } from "react-i18next";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "application/pdf"];
const MAX_SIZE_MB = 10;

interface ProofOfPaymentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shipItems: ShipItem[];
}

export function ProofOfPaymentSheet({
  open,
  onOpenChange,
  shipItems,
}: ProofOfPaymentSheetProps) {
  const { t } = useTranslation(["shipment", "common"]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { mutate, isPending } = useUploadProofOfPayment();

  // Reset state when sheet closes
  useEffect(() => {
    if (!open) {
      setSelectedIds(new Set());
      setFile(null);
      setFileError(null);
      setUploadError(null);
    }
  }, [open]);

  const toggleItem = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === shipItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(shipItems.map((i) => i.id)));
    }
  };

  const validateFile = (f: File): string | null => {
    if (!ALLOWED_TYPES.includes(f.type)) {
      return t("shipment:proof_of_payment.invalid_type");
    }
    if (f.size / 1024 / 1024 > MAX_SIZE_MB) {
      return t("shipment:proof_of_payment.file_too_large", { max: MAX_SIZE_MB });
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0] ?? null;
    setFile(null);
    setFileError(null);
    if (chosen) {
      const err = validateFile(chosen);
      if (err) {
        setFileError(err);
      } else {
        setFile(chosen);
      }
    }
  };

  const handleUpload = () => {
    if (!file || selectedIds.size === 0) return;
    setUploadError(null);

    mutate(
      { shipItemIds: Array.from(selectedIds), file },
      {
        onSuccess: () => {
          toast.success(t("shipment:proof_of_payment.upload_success"));
          onOpenChange(false);
        },
        onError: (err: Error) => {
          const msg = err.message || t("shipment:proof_of_payment.upload_failed");
          setUploadError(msg);
          toast.error(msg);
        },
      },
    );
  };

  const isImage = file
    ? ["image/jpeg", "image/jpg", "image/png"].includes(file.type)
    : false;

  const allSelected = selectedIds.size === shipItems.length && shipItems.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex flex-col rounded-t-xl p-0 max-h-[90vh] overflow-hidden w-full"
      >
        <SheetHeader className="shrink-0 border-b px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-500/10">
              <CreditCard className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <SheetTitle className="text-xl">
                {t("shipment:proof_of_payment.title")}
              </SheetTitle>
              <SheetDescription>
                {t("shipment:proof_of_payment.subtitle")}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="p-6 space-y-6">

            {/* Step 1: Select ship items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-foreground">
                  {t("shipment:proof_of_payment.select_items")}
                  {selectedIds.size > 0 && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      ({selectedIds.size} {t("shipment:proof_of_payment.selected")})
                    </span>
                  )}
                </p>
                {shipItems.length > 1 && (
                  <button
                    type="button"
                    onClick={toggleAll}
                    className="text-xs text-primary hover:underline"
                  >
                    {allSelected
                      ? t("common:buttons.clear")
                      : t("shipment:proof_of_payment.select_all")}
                  </button>
                )}
              </div>

              {shipItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-muted-foreground/30 bg-muted/20 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    {t("shipment:proof_of_payment.no_items")}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border divide-y divide-border">
                  {shipItems.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    const containerCount = item.containers?.length ?? 0;
                    const price = Number(item.computed_price) || 0;
                    const currency = item.currency ?? "ETB";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        className={`w-full flex items-center gap-3 p-3 text-left transition-colors ${
                          isSelected ? "bg-primary/5" : "hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleItem(item.id)}
                          className="shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {t("shipment:proof_of_payment.ship_item_id", { id: item.id })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {containerCount} container{containerCount !== 1 ? "s" : ""} ·{" "}
                            {price.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            {currency}
                          </p>
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          {String(item.status ?? "")}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: Choose file */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-foreground">
                {t("shipment:proof_of_payment.choose_file")}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
              />

              <Button
                type="button"
                variant="outline"
                className="w-full h-10 flex items-center justify-center gap-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={isPending}
              >
                <Upload className="h-4 w-4" />
                {t("shipment:documents.browse_files")}
              </Button>

              {fileError && (
                <p className="text-xs font-medium text-destructive italic animate-in fade-in slide-in-from-top-1">
                  {fileError}
                </p>
              )}

              {file && (
                <div className="flex items-center gap-3 border rounded-md p-3 min-w-0">
                  <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded bg-primary/10">
                    {isImage ? (
                      <ImageIcon className="h-4 w-4 text-primary" />
                    ) : (
                      <FileText className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    onClick={() => {
                      setFile(null);
                      setFileError(null);
                    }}
                    disabled={isPending}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {uploadError && (
                <p className="text-xs font-medium text-destructive italic animate-in fade-in slide-in-from-top-1">
                  {uploadError}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full h-10"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                {t("common:buttons.cancel")}
              </Button>
              <Button
                className="w-full h-10 bg-green-600 hover:bg-green-700 text-white"
                disabled={!file || selectedIds.size === 0 || isPending}
                onClick={handleUpload}
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t("shipment:proof_of_payment.uploading")}
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    {t("shipment:proof_of_payment.upload_button")}
                    {selectedIds.size > 0 && ` (${selectedIds.size})`}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
