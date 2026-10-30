"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FolderOpen, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShipmentDocuments } from "../../../server/hooks/use-shipment-documents";
import { useShipment } from "../../../server/hooks/use-shipment";
import { ShipmentDocumentRow } from "./shipment-document-row";
import {
  UploadShipmentDocumentDialog,
  type ShipmentDocumentType,
} from "./upload-shipment-document-dialog";
import { RequiredDocumentsChecklist } from "./document-review-status";

export function ShipmentDocumentsCard({
  shipId,
  variant = "default",
}: {
  shipId: number | null;
  variant?: "default" | "mobile";
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState<ShipmentDocumentType>("BILL_OF_LADING");
  const { data, isLoading } = useShipmentDocuments(shipId as number);
  const { data: shipment } = useShipment(shipId);

  const documents = data ?? [];
  const existingTypes = documents.map((d) => d.document_type);
  // Uploads / re-uploads / deletes are only accepted while the ship is still `created`
  const canModify = !shipment?.status || shipment.status === "created";

  const openUpload = (type?: string) => {
    const missing = (["BILL_OF_LADING", "PACKING_LIST"] as const).find(
      (x) => !existingTypes.includes(x),
    );
    setUploadType(((type as ShipmentDocumentType) || missing || "BILL_OF_LADING") as ShipmentDocumentType);
    setUploadOpen(true);
  };

  const dialog = shipId ? (
    <UploadShipmentDocumentDialog
      shipId={shipId}
      open={uploadOpen}
      onOpenChange={setUploadOpen}
      defaultType={uploadType}
      existingTypes={existingTypes}
    />
  ) : null;

  if (variant === "mobile" && shipId) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold text-foreground">
            <FolderOpen className="h-5 w-5 text-primary" />
            {t("shipment:documents.title")}
          </span>
          {canModify && (
            <Button
              size="sm"
              variant="ghost"
              className="text-primary hover:text-primary hover:bg-primary/10"
              onClick={() => openUpload()}
            >
              <Upload className="h-4 w-4 mr-1" />
              {t("shipment:documents.upload")}
            </Button>
          )}
        </div>
        {dialog}
        {!isLoading && (
          <RequiredDocumentsChecklist documents={documents} shipStatus={shipment?.status} compact />
        )}
        {isLoading && (
          <p className="text-sm text-muted-foreground py-2">
            {t("shipment:documents.loading")}
          </p>
        )}
        {!isLoading && documents.length === 0 && (
          <p className="text-sm text-muted-foreground py-2">
            {t("shipment:documents.no_documents")}
          </p>
        )}
        {!isLoading && documents.length > 0 && (
          <div className="border rounded-md divide-y divide-border">
            {documents.map((doc) => (
              <ShipmentDocumentRow
                key={doc.id}
                shipId={shipId}
                document={doc}
                compact
                canModify={canModify}
                onReplace={openUpload}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-md p-4 flex items-center justify-between gap-3 bg-card text-card-foreground shadow-sm">
        <div>
          <p className="font-medium">{t("shipment:documents.shipment_documents")}</p>
          <p className="text-sm text-muted-foreground">
            {canModify
              ? t("shipment:documents.manage_files")
              : t("shipment:doc_review.locked_hint")}
          </p>
        </div>
        {canModify && (
          <Button onClick={() => openUpload()} disabled={!shipId}>
            <Plus className="mr-2 h-4 w-4" />
            {t("common:buttons.upload")}
          </Button>
        )}
      </div>
      {dialog}

      {!shipId && (
        <div className="border border-dashed rounded-md p-8 text-center bg-muted/20">
          <p className="text-sm text-muted-foreground">
            {t("shipment:documents.select_hint")}
          </p>
        </div>
      )}

      {shipId && !isLoading && (
        <RequiredDocumentsChecklist documents={documents} shipStatus={shipment?.status} />
      )}

      {shipId && isLoading && (
        <div className="text-sm text-muted-foreground">{t("shipment:documents.loading")}</div>
      )}

      {shipId && !isLoading && documents.length === 0 && (
        <div className="text-sm text-muted-foreground">
          {t("shipment:documents.no_documents")}
        </div>
      )}

      {shipId &&
        !isLoading &&
        documents.map((doc) => (
          <ShipmentDocumentRow
            key={doc.id}
            shipId={shipId as number}
            document={doc}
            canModify={canModify}
            onReplace={openUpload}
          />
        ))}
    </div>
  );
}
