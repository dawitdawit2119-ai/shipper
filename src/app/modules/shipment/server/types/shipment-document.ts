// shipment/server/types/shipment-document.ts

import type { VerificationSummary } from "@/components/verification/types";

/**
 * Backend DocumentStatusEnum: pending (awaiting CS review), approved, in_active (rejected by CS).
 * "rejected" is accepted for older payloads.
 */
export type ShipmentDocumentStatus = "pending" | "approved" | "in_active" | "rejected";

export type ShipmentDocumentType = "BILL_OF_LADING" | "PACKING_LIST" | "OTHER";

/** Both must be approved by CS before a price can be requested (MISSING_SHIP_DOCUMENTS). */
export const REQUIRED_SHIPMENT_DOCUMENT_TYPES: ShipmentDocumentType[] = [
  "BILL_OF_LADING",
  "PACKING_LIST",
];

export interface ShipmentDocument {
  id: number;

  ship_id?: number;

  document_type: string;
  status?: ShipmentDocumentStatus;

  file_path: string;
  file_ext?: string;

  expired_at?: string | null;
  rejection_reason?: string | null;

  presigned_url?: string | null;

  /** Verification summary (document-verification contract section 5); absent on old uploads. */
  verification?: VerificationSummary | null;

  created_at: string;
  updated_at?: string;
}

/** Normalised review state for the UI. */
export type DocumentReviewState = "missing" | "pending" | "approved" | "rejected";

export function documentReviewState(doc?: ShipmentDocument | null): DocumentReviewState {
  if (!doc) return "missing";
  if (doc.status === "approved") return "approved";
  if (doc.status === "in_active" || doc.status === "rejected") return "rejected";
  return "pending";
}
