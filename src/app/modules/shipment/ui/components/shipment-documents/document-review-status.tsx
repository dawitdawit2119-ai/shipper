"use client";

import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, FileQuestion, XCircle, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  REQUIRED_SHIPMENT_DOCUMENT_TYPES,
  documentReviewState,
  type DocumentReviewState,
  type ShipmentDocument,
} from "@/app/modules/shipment/server/types/shipment-document";

const STATE_CLASS: Record<DocumentReviewState, string> = {
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-0",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-0",
  rejected: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200 border-0",
  missing: "bg-muted text-muted-foreground border-0",
};

const STATE_ICON = {
  approved: CheckCircle2,
  pending: Clock,
  rejected: XCircle,
  missing: FileQuestion,
} as const;

export function DocumentReviewBadge({
  state,
  className,
}: {
  state: DocumentReviewState;
  className?: string;
}) {
  const { t } = useTranslation(["shipment"]);
  const Icon = STATE_ICON[state];
  return (
    <Badge className={cn("gap-1", STATE_CLASS[state], className)}>
      <Icon className="h-3 w-3" />
      {t(`shipment:doc_review.state.${state}`)}
    </Badge>
  );
}

/** Latest document per type (backend keeps one per type; guard against duplicates). */
export function latestByType(documents: ShipmentDocument[]): Map<string, ShipmentDocument> {
  const map = new Map<string, ShipmentDocument>();
  documents.forEach((d) => {
    const prev = map.get(d.document_type);
    const ts = (x: ShipmentDocument) => new Date(x.updated_at ?? x.created_at).getTime();
    if (!prev || ts(d) > ts(prev)) map.set(d.document_type, d);
  });
  return map;
}

export function requiredDocumentsApproved(documents: ShipmentDocument[]): boolean {
  const byType = latestByType(documents);
  return REQUIRED_SHIPMENT_DOCUMENT_TYPES.every(
    (type) => documentReviewState(byType.get(type)) === "approved",
  );
}

const TYPE_LABEL_KEY: Record<string, string> = {
  BILL_OF_LADING: "common:document_types.bill_of_lading",
  PACKING_LIST: "common:document_types.packing_list",
};

/**
 * Checklist: Bill of Lading + Packing List must both be approved by CS
 * before a price can be requested (backend error MISSING_SHIP_DOCUMENTS).
 */
export function RequiredDocumentsChecklist({
  documents,
  shipStatus,
  compact,
}: {
  documents: ShipmentDocument[];
  shipStatus?: string | null;
  compact?: boolean;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const byType = latestByType(documents);
  const allApproved = requiredDocumentsApproved(documents);
  if (shipStatus && shipStatus !== "created" && allApproved) return null;

  return (
    <div
      className={cn(
        "rounded-md border p-3 space-y-2",
        allApproved
          ? "border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20"
          : "border-amber-200 bg-amber-50/50 dark:bg-amber-950/20",
        compact && "p-2.5",
      )}
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        {allApproved ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        ) : (
          <ShieldAlert className="h-4 w-4 text-amber-600" />
        )}
        {allApproved
          ? t("shipment:doc_review.all_approved")
          : t("shipment:doc_review.required_title")}
      </p>
      {!allApproved && (
        <p className="text-xs text-muted-foreground">{t("shipment:doc_review.required_hint")}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {REQUIRED_SHIPMENT_DOCUMENT_TYPES.map((type) => (
          <div key={type} className="flex items-center gap-1.5 text-xs">
            <span className="font-medium">{t(TYPE_LABEL_KEY[type])}</span>
            <DocumentReviewBadge state={documentReviewState(byType.get(type))} />
          </div>
        ))}
      </div>
    </div>
  );
}
