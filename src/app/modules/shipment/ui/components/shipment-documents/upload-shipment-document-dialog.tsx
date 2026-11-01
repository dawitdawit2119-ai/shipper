"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FileText, Upload, X } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useCreateShipmentDocument } from "@/app/modules/shipment/server/hooks/use-create-shipment-document";
import type { ShipmentDocument } from "@/app/modules/shipment/server/types/shipment-document";
import { useContainers } from "@/app/modules/container/server/hooks/use-containers";
import { useOnboardingMe } from "@/app/modules/onboarding/server/hooks/use-onboarding";
import { normalizeContainerNumber } from "@/components/verification/iso6346";
import { VerificationResultPanel } from "@/components/verification/verification-result-panel";
import { useTranslation } from "react-i18next";
import {
  EMPTY_SHIP_DECLARED,
  ShipmentDeclaredFieldsSection,
  hasShipDeclaredFields,
  validateShipDeclared,
  type ShipContainerRef,
  type ShipDeclaredKey,
  type ShipDeclaredValues,
} from "./shipment-declared-fields";

/* ----------------------------------------
   Hard-coded shipment document types
----------------------------------------- */
const SHIPMENT_DOCUMENT_TYPES = [
  { value: "BILL_OF_LADING", labelKey: "common:document_types.bill_of_lading" },
  { value: "PACKING_LIST", labelKey: "common:document_types.packing_list" },
] as const;

type ShipmentDocumentType = (typeof SHIPMENT_DOCUMENT_TYPES)[number]["value"];

interface Props {
  shipId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-selected type (e.g. when replacing a rejected document) */
  defaultType?: ShipmentDocumentType;
  /** Document types that already exist for this ship (upload replaces them) */
  existingTypes?: string[];
}

export type { ShipmentDocumentType };

export function UploadShipmentDocumentDialog({
  shipId,
  open,
  onOpenChange,
  defaultType = "BILL_OF_LADING",
  existingTypes = [],
}: Props) {
  const { t } = useTranslation(["shipment", "common"]);
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<ShipmentDocumentType>(defaultType);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Declared fields typed by the user, on top of the pre-fill (ship containers, org name).
  const [overrides, setOverrides] = useState<Partial<ShipDeclaredValues>>({});
  const [declaredErrors, setDeclaredErrors] = useState<Partial<Record<ShipDeclaredKey, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  // After a successful upload the sheet shows the verification result.
  const [uploaded, setUploaded] = useState<ShipmentDocument | null>(null);
  const [uploadCount, setUploadCount] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { mutate, isPending } = useCreateShipmentDocument(shipId);

  const { data: containersData } = useContainers(
    { ship_id: shipId, per_page: 100 },
    // The containers hook caches forever by default; the ship's list can change, so refresh.
    { enabled: open && !!shipId, staleTime: 30_000, refetchOnMount: true },
  );
  const { data: onboardingMe } = useOnboardingMe({ enabled: open });

  const shipContainers: ShipContainerRef[] = (containersData?.items ?? []).map((c) => ({
    container_number: c.container_number,
    gross_weight: c.gross_weight,
  }));
  const shipNumbers = shipContainers
    .map((c) => normalizeContainerNumber(c.container_number ?? ""))
    .filter(Boolean);

  const declaredValues: ShipDeclaredValues = {
    ...EMPTY_SHIP_DECLARED,
    container_numbers: shipNumbers,
    consignee_name: onboardingMe?.organization?.name ?? "",
    ...overrides,
  };

  useEffect(() => {
    if (!open) {
      setFile(null);
      setUploadError(null);
      setOverrides({});
      setDeclaredErrors({});
      setSubmitted(false);
      setUploaded(null);
      setShowResult(false);
    } else {
      setType(defaultType);
    }
  }, [open, defaultType]);

  const replacing = existingTypes.includes(type) || !!uploaded;

  const handleDeclaredChange = <K extends ShipDeclaredKey>(
    field: K,
    value: ShipDeclaredValues[K],
  ) => {
    setOverrides((prev) => ({ ...prev, [field]: value }));
    if (submitted) {
      const result = validateShipDeclared(type, { ...declaredValues, [field]: value });
      setDeclaredErrors(result.ok ? {} : result.errors);
    }
  };

  const handleSubmit = () => {
    if (!file) return;
    setUploadError(null);
    setSubmitted(true);

    const validation = validateShipDeclared(type, declaredValues);
    if (!validation.ok) {
      setDeclaredErrors(validation.errors);
      setUploadError(t("shipment:declared.errors.fix_fields"));
      return;
    }
    setDeclaredErrors({});

    // Re-uploading (also "fix and re-upload") is the same POST: it replaces the document of
    // this type and re-runs the checks with the corrected declared fields.
    mutate(
      { document_type: type, file, declared_fields: validation.declared },
      {
        onSuccess: (doc) => {
          setUploaded(doc);
          setUploadCount((c) => c + 1);
          setShowResult(true);
        },
        onError: (err: Error) => {
          setUploadError(err.message || t("shipment:documents.upload_failed"));
        },
      },
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex flex-col rounded-t-xl p-0 max-h-[90vh] overflow-hidden w-full"
      >
        <SheetHeader className="shrink-0 border-b px-6 py-4">
          <SheetTitle className="text-xl">{t("shipment:documents.upload_document")}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
          {showResult && uploaded ? (
            <div className="p-6 w-full max-w-2xl mx-auto">
              <VerificationResultPanel
                subjectType="ship_document"
                subjectId={uploaded.id}
                initial={uploaded.verification}
                uploadKey={uploadCount}
                documentStatus={uploaded.status}
                onFix={() => setShowResult(false)}
                onDone={() => onOpenChange(false)}
              />
            </div>
          ) : (
            <div className="p-6 space-y-6 w-full max-w-2xl mx-auto overflow-hidden">
              {/* Document type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  {t("shipment:documents.document_type")}
                </label>

                <Select
                  value={type}
                  onValueChange={(value) => {
                    setType(value as ShipmentDocumentType);
                    setDeclaredErrors({});
                    setSubmitted(false);
                  }}
                >
                  <SelectTrigger className="w-full h-10">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    {SHIPMENT_DOCUMENT_TYPES.map((dt) => (
                      <SelectItem key={dt.value} value={dt.value}>
                        {t(dt.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <p className="text-xs text-muted-foreground">
                {replacing
                  ? t("shipment:doc_review.replace_notice")
                  : t("shipment:doc_review.upload_notice")}
              </p>

              {/* File picker */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  {t("shipment:documents.choose_file")}
                </label>

                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const selectedFile = e.target.files?.[0] ?? null;
                    setFile(selectedFile);
                    setUploadError(null);
                  }}
                />

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-10 flex items-center justify-center gap-2"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {t("shipment:documents.browse_files")}
                </Button>

                {file && (
                  <div className="flex items-center gap-3 border rounded-md p-3 min-w-0">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p
                        className="truncate text-sm font-medium"
                        title={file.name}
                      >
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
                        setUploadError(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      disabled={isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Declared fields (BL number, container numbers, ...) */}
              {hasShipDeclaredFields(type) && (
                <ShipmentDeclaredFieldsSection
                  documentType={type}
                  values={declaredValues}
                  errors={declaredErrors}
                  onChange={handleDeclaredChange}
                  shipContainers={shipContainers}
                  disabled={isPending}
                />
              )}

              {uploadError && (
                <p className="text-xs font-medium text-destructive mt-1 italic animate-in fade-in slide-in-from-top-1">
                  {uploadError}
                </p>
              )}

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
                  className="w-full h-10"
                  disabled={!file || isPending}
                  onClick={handleSubmit}
                >
                  {isPending ? t("shipment:documents.uploading") : t("shipment:documents.upload_document")}
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
