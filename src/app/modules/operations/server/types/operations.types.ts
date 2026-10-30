/**
 * Mirrors platform-backend:
 *  - src/api/schemas/compliance.py (customs + detention/demurrage)
 *  - src/api/endpoints/document_vault.py (VaultListResponse)
 * Decimals are serialized as strings.
 */

type Money = string | number;

/* ---------------------------------------------------------------- customs */

export const CUSTOMS_STATUSES = [
  "not_started",
  "documents_submitted",
  "under_assessment",
  "duty_assessed",
  "duty_paid",
  "inspection",
  "released",
  "held",
] as const;
export type CustomsStatus = (typeof CUSTOMS_STATUSES)[number];

export type CustomsOffice =
  | "modjo"
  | "kality"
  | "dire_dawa"
  | "semera"
  | "galafi"
  | "bole"
  | "other";

export type CustomsDocumentType =
  | "declaration"
  | "release_order"
  | "duty_assessment"
  | "duty_receipt"
  | "inspection_report"
  | "other";

export interface CustomsStatusEvent {
  id: number;
  from_status: CustomsStatus | null;
  to_status: CustomsStatus | null;
  note: string | null;
  actor_user_id: number | null;
  actor_organization_id: number | null;
  occurred_at: string;
}

export interface CustomsDocument {
  id: number;
  declaration_id: number;
  ship_id: number;
  document_type: CustomsDocumentType;
  file_ext: string;
  original_filename: string | null;
  uploaded_by: number | null;
  created_at: string;
  presigned_url: string | null;
}

export interface CustomsDeclaration {
  id: number;
  ship_id: number;
  clearing_agent_id: number | null;
  declaration_number: string | null;
  customs_office: CustomsOffice;
  status: CustomsStatus;
  duty_amount: Money | null;
  duty_currency: string;
  status_changed_at: string | null;
  released_at: string | null;
  created_at: string;
  updated_at: string;
  events: CustomsStatusEvent[];
  documents: CustomsDocument[];
}

export interface CustomsDeclarationListResponse {
  status: boolean;
  message?: string | null;
  items: CustomsDeclaration[];
}

/* ---------------------------------------------------- detention & demurrage */

export interface RateTier {
  from_day: number;
  to_day: number | null;
  daily_rate: Money;
}

/** PATCH /demurrage/containers/{id}/free-time body (and bulk defaults). */
export interface FreeTimeFields {
  shipping_line?: string | null;
  discharge_date?: string | null;
  port_free_days?: number | null;
  detention_free_days?: number | null;
  port_rate_tiers?: RateTier[] | null;
  detention_rate_tiers?: RateTier[] | null;
  currency?: string | null;
  /** Explicit null clears it on PATCH (ignored on the bulk PUT). */
  gate_out_at?: string | null;
  /** Explicit null clears it on PATCH (ignored on the bulk PUT). */
  empty_returned_at?: string | null;
}

export interface ContainerFreeTimeUpsert extends FreeTimeFields {
  container_id: number;
}

export interface ShipFreeTimeBulkRequest {
  defaults?: FreeTimeFields | null;
  items: ContainerFreeTimeUpsert[];
}

export interface ContainerFreeTime {
  id: number;
  container_id: number;
  ship_id: number | null;
  shipping_line: string | null;
  discharge_date: string;
  port_free_days: number;
  detention_free_days: number;
  port_rate_tiers: RateTier[];
  detention_rate_tiers: RateTier[];
  currency: string;
  gate_out_at: string | null;
  empty_returned_at: string | null;
  updated_at: string;
}

export interface GenericCUDResponse<T> {
  status: boolean;
  error_message?: string | null;
  success_message?: string | null;
  result?: T | null;
}

export interface ChargeClock {
  started_at: string | null;
  stopped_at: string | null;
  running: boolean;
  free_days: number;
  days_used: number;
  free_days_left: number;
  last_free_day: string | null;
  chargeable_days: number;
  charges_to_date: Money;
  projected_chargeable_days: number;
  projected_charges: Money;
}

export type DemurrageState = "ok" | "warning" | "accruing" | "closed";

export interface ContainerDemurrageStatus {
  container_id: number;
  container_number: string;
  is_returning: boolean;
  ship_id: number | null;
  tracking_number: string | null;
  shipping_line: string | null;
  currency: string;
  port: ChargeClock;
  detention: ChargeClock | null;
  /** "port" | "detention" | null when all clocks stopped */
  active_clock: "port" | "detention" | null;
  free_days_left: number | null;
  total_charges_to_date: Money;
  total_projected_charges: Money;
  projection_date: string;
  state: DemurrageState;
}

export interface DemurrageDashboardResponse {
  status: boolean;
  message?: string | null;
  as_of: string;
  projection_date: string;
  items: ContainerDemurrageStatus[];
  /** Container ids only (no number / ship id). */
  containers_missing_free_time: number[];
  /** currency -> amount (string) */
  totals_to_date: Record<string, Money>;
  totals_projected: Record<string, Money>;
}

/* ----------------------------------------------------------- document vault */

export interface VaultEntry {
  /** Path inside the ZIP, e.g. "shipment/bill_of_lading_12.pdf" */
  file: string;
  category: string;
  document_type: string;
  document_id: number;
}

export interface VaultListResponse {
  status: boolean;
  ship_id: number;
  tracking_number: string | null;
  total: number;
  items: VaultEntry[];
}
