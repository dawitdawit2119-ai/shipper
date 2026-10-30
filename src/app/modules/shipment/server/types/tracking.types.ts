// /tracking/shipper/ships/{id}/milestones, /eta and POST /ship/{id}/share-tracking

export type GeofenceType =
  | "port"
  | "border"
  | "dry_port"
  | "warehouse"
  | "checkpoint"
  | "custom";

export type MilestoneType =
  | "entered"
  | "exited"
  | "picked_up"
  | "delivered"
  | "customs_cleared"
  | "customs_hold"
  | "gate_out"
  | "manual";

export interface ShipMilestone {
  id: number;
  ship_id: number;
  ship_item_id: number;
  truck_id?: number | null;
  geofence_id?: number | null;
  geofence_name?: string | null;
  geofence_type?: GeofenceType | null;
  type: MilestoneType;
  source: "gps" | "manual" | "system";
  occurred_at: string;
  latitude?: number | null;
  longitude?: number | null;
  note?: string | null;
}

export interface ShipItemEta {
  ship_item_id: number;
  status: string;
  eta?: string | null;
  computed_at?: string | null;
  method?: string | null;
  /** 0..1 */
  confidence?: number | null;
  remaining_km?: number | null;
  speed_kmh?: number | null;
  delivery_date?: string | null;
  late?: boolean | null;
}

export interface ShareTrackingPayload {
  phones: string[];
  include_my_organization?: boolean;
}

export interface ShareTrackingResult {
  ship_id: number;
  tracking_url: string;
  recipients: number;
  remaining_today: number;
}

/** GenericCUDResponse[T] */
export interface CudResponse<T> {
  status: boolean;
  error_message?: string | null;
  success_message?: string | null;
  result: T;
}
