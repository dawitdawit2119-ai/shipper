// /ship-templates (CRUD), /ship-templates/from-ship/{ship_id}, /ship-templates/{id}/create-ship

import type { Shipment } from "./shipment.types";

export interface TemplateContainerSpec {
  container_size: "twenty_feet" | "forty_feet";
  container_type: "dry" | "reefer" | "open_top" | "tank";
  gross_weight: number;
  gross_weight_unit?: "kg";
  tare_weight?: number | null;
  is_returning?: boolean;
  recommended_truck_type?: "flatbed" | "trailer" | null;
  container_details?: { commodity: string[]; instruction: string } | null;
  return_location_info?: Record<string, unknown> | null;
  sequencing_priority?: number | null;
  quantity: number;
}

export interface ShipTemplate {
  id: number;
  organization_id: number;
  name: string;
  origin: string;
  destination: string;
  pickup_facility?: Record<string, unknown> | null;
  delivery_facility?: Record<string, unknown> | null;
  shipment_details?: {
    bill_of_lading_number?: string | null;
    pickup_number?: string | null;
    delivery_number?: string | null;
  } | null;
  container_specs: TemplateContainerSpec[];
  default_clearing_agent_id?: number | null;
  default_insurance_product_id?: number | null;
  notes?: string | null;
  last_used_at?: string | null;
  use_count: number;
  source_ship_id?: number | null;
  created_by_user_id?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ShipTemplateListResponse {
  status?: boolean;
  message?: string;
  items: ShipTemplate[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface ShipTemplateListParams {
  page?: number;
  per_page?: number;
  name?: string;
  origin?: string;
  destination?: string;
}

export interface ShipTemplateUpsertPayload {
  name: string;
  /** Backend LocationEnum value */
  origin: string;
  destination: string;
  container_specs: TemplateContainerSpec[];
  default_clearing_agent_id?: number | null;
  default_insurance_product_id?: number | null;
  notes?: string | null;
}

export interface SaveShipAsTemplatePayload {
  name: string;
  notes?: string | null;
  include_containers?: boolean;
  include_shipment_details?: boolean;
}

export interface CreateShipFromTemplatePayload {
  pickup_date: string;
  delivery_date: string;
  /** One list per template container spec (same order), up to `quantity` numbers each */
  container_numbers?: string[][] | null;
  shipment_details?: { bill_of_lading_number: string } | null;
  include_containers?: boolean;
  assign_clearing_agent?: boolean;
  insurance_declared_value?: number | null;
}

export interface TemplateCreatedContainer {
  id: number;
  container_number: string;
  container_size: string;
  container_type: string;
  gross_weight: number;
  is_returning: boolean;
  status: string;
  ship_id?: number | null;
}

export interface CreateShipFromTemplateResult {
  ship: Shipment;
  containers: TemplateCreatedContainer[];
  placeholder_container_ids: number[];
  clearing_agent_id?: number | null;
  ship_insurance_id?: number | null;
  next_steps: string[];
}
