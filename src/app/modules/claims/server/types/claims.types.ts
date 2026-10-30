import type { Money } from "@/app/modules/dashboard/server/api/api-fetch";

// Mirrors src/api/schemas/claims.py and src/domain/enums/claims.py

export const INCIDENT_TYPES = [
  "breakdown",
  "accident",
  "theft",
  "damage",
  "delay",
  "customs",
  "other",
] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

export const INCIDENT_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type IncidentSeverity = (typeof INCIDENT_SEVERITIES)[number];

export const INCIDENT_STATUSES = ["open", "investigating", "resolved", "closed"] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const CLAIM_TYPES = ["cargo_damage", "cargo_loss", "delay", "other"] as const;
export type ClaimType = (typeof CLAIM_TYPES)[number];

export const CLAIM_STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "settled",
] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

/** `platform` exists in the backend enum but is not offered to shippers in the UI. */
export const CLAIM_AGAINST_PARTIES = ["transporter", "insurer"] as const;
export type ClaimAgainstParty = (typeof CLAIM_AGAINST_PARTIES)[number] | "platform";

/** Backend accepts pdf, jpg, png, tiff. */
export const INCIDENT_ATTACHMENT_ACCEPT =
  "image/jpeg,image/png,image/tiff,application/pdf,.pdf,.jpg,.jpeg,.png,.tif,.tiff";

export type Incident = {
  id: number;
  ship_id: number;
  ship_item_id: number | null;
  container_id: number | null;
  truck_id: number | null;
  driver_id: number | null;
  shipper_organization_id: number;
  transporter_organization_id: number | null;
  truck_alert_id: number | null;
  type: IncidentType;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string | null;
  description: string | null;
  occurred_at: string;
  latitude: number | null;
  longitude: number | null;
  location_description: string | null;
  reported_by_user_id: number;
  reported_by_organization_id: number | null;
  reported_by_role: string;
  resolution_note: string | null;
  resolved_at: string | null;
  resolved_by_user_id: number | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  attachment_count: number;
};

export type IncidentCreatePayload = {
  ship_id: number;
  ship_item_id?: number | null;
  container_id?: number | null;
  type: IncidentType;
  severity?: IncidentSeverity;
  title?: string | null;
  description?: string | null;
  occurred_at?: string | null; // ISO; cannot be in the future
  latitude?: number | null;
  longitude?: number | null;
  location_description?: string | null;
};

export type IncidentListParams = {
  page?: number;
  per_page?: number;
  ship_id?: number;
  ship_item_id?: number;
  status?: IncidentStatus;
  type?: IncidentType;
  severity?: IncidentSeverity;
};

export type IncidentAttachment = {
  id: number;
  incident_id: number;
  file_path: string;
  file_ext: string;
  file_name: string | null;
  content_type: string | null;
  description: string | null;
  uploaded_by_user_id: number;
  uploaded_by_organization_id: number | null;
  created_at: string;
  presigned_url: string | null;
};

export type Claim = {
  id: number;
  claim_number: string;
  incident_id: number;
  ship_id: number;
  ship_item_id: number | null;
  claimant_organization_id: number;
  against_party: ClaimAgainstParty;
  against_organization_id: number | null;
  ship_insurance_id: number | null;
  claim_type: ClaimType;
  description: string | null;
  claimed_amount: Money;
  currency: string;
  approved_amount: Money | null;
  status: ClaimStatus;
  created_by_user_id: number;
  submitted_at: string | null;
  submitted_by_user_id: number | null;
  review_started_at: string | null;
  decision_note: string | null;
  decided_by_user_id: number | null;
  decided_at: string | null;
  settled_at: string | null;
  settled_by_user_id: number | null;
  settlement_reference: string | null;
  payable_id: number | null;
  payable_hold_applied: boolean;
  deduction_amount: Money | null;
  deduction_applied_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClaimCreatePayload = {
  incident_id: number;
  against_party: ClaimAgainstParty;
  claim_type: ClaimType;
  claimed_amount: string; // decimal string, > 0, max 2 decimals
  currency?: string;
  description?: string | null;
  submit: boolean;
};

export type ClaimUpdatePayload = {
  claim_type?: ClaimType;
  claimed_amount?: string;
  description?: string | null;
};

export type ClaimListParams = {
  page?: number;
  per_page?: number;
  ship_id?: number;
  incident_id?: number;
  status?: ClaimStatus;
  against_party?: ClaimAgainstParty;
};
