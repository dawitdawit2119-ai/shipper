// GET /pricing/estimate, /pricing/estimate/ship/{id}, /pricing/contract-rates
// Decimal fields arrive as JSON strings (pydantic Decimal) — use toNumber() before math.

export type EstimateConfidence = "contract" | "high" | "medium" | "low" | "none";

export type ContainerSize = "twenty_feet" | "forty_feet";

export interface EstimateLoad {
  load_number: number;
  container_size: ContainerSize;
  container_count: number;
  container_ids: number[];
  weight_kg?: number | null;
  is_returning: boolean;
  /** contract | quotes | history | quotes+history */
  price_source?: string | null;
  quote_data_points: number;
  history_data_points: number;
  market_median?: string | number | null;
  history_median?: string | number | null;
  low?: string | number | null;
  high?: string | number | null;
  suggested?: string | number | null;
  returning_fee?: string | number | null;
  contract_rate_id?: number | null;
}

export interface PriceEstimate {
  origin: string;
  destination: string;
  currency: string;
  truck_loads: number;
  container_count: number;
  price_low?: string | number | null;
  price_high?: string | number | null;
  suggested_price?: string | number | null;
  returning_fee_total: string | number;
  fuel_surcharge_pct: string | number;
  confidence: EstimateConfidence;
  /** Fewest data points of any load */
  data_points?: number | null;
  contract_rate_id?: number | null;
  history_days: number;
  loads: EstimateLoad[];
  note?: string | null;
}

export interface PriceEstimateParams {
  /** Backend LocationEnum value, e.g. "Addis Ababa" (use toBackendLocation). */
  origin: string;
  destination: string;
  container_size: ContainerSize;
  container_count: number;
  /** Gross weight (kg): one value for all containers, or one per container */
  weights?: number[];
  is_returning?: boolean;
  truck_type?: "flatbed" | "trailer";
}

export type ContractPriceUnit = "per_load" | "per_container";

export interface ContractRate {
  id: number;
  shipper_id: number;
  transporter_id?: number | null;
  origin: string;
  destination: string;
  container_size: ContainerSize;
  price: string | number;
  price_unit: ContractPriceUnit;
  currency: string;
  valid_from: string;
  valid_to?: string | null;
  monthly_volume_commitment?: number | null;
  status: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractRateListResponse {
  status?: boolean;
  message?: string;
  items: ContractRate[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}
