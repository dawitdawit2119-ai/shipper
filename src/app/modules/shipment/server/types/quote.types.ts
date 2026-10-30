// /finance/shipper/ships/{id}/quote, /quote/pdf, /insurance*, /insurance-products
// Money fields are JSON strings with 2 decimals.

export interface QuoteContainer {
  container_number: string;
  size?: string | null;
  type?: string | null;
  is_returning: boolean;
}

export interface QuoteGroupItem {
  ship_item_id: number;
  containers: QuoteContainer[];
  freight: string;
  returning_fee: string;
  subtotal: string;
}

export interface QuoteGroup {
  transporter_id: number;
  transporter_name?: string | null;
  items: QuoteGroupItem[];
  subtotal: string;
}

export interface QuoteInsurance {
  ship_insurance_id: number;
  product_id: number;
  product_name?: string | null;
  insurer_name?: string | null;
  declared_value: string;
  rate_percent: string;
  premium: string;
}

export interface QuoteSnapshot {
  quote_reference: string;
  ship_id: number;
  tracking_number: string;
  shipper_id: number;
  currency: string;
  origin: string;
  destination: string;
  pickup_date: string;
  delivery_date: string;
  groups: QuoteGroup[];
  insurance: QuoteInsurance | null;
  payment_terms?: { credit_days: number; billing_cycle: string };
  freight_vat_rate: string;
  terms_version: string;
  totals: {
    freight: string;
    returning_fees: string;
    insurance: string;
    vat: string;
    total: string;
  };
}

export interface ShipQuote {
  quote_reference: string;
  /** Send back as `quote_hash` with accept-ship; 409 QUOTE_CHANGED if it no longer matches */
  document_hash: string;
  valid_until: string;
  snapshot: QuoteSnapshot;
}

export interface InsuranceProduct {
  id: number;
  name: string;
  insurer_name: string;
  rate_percent: string;
  min_premium: string;
  max_declared_value?: string | null;
  currency: string;
  description?: string | null;
  terms_url?: string | null;
  active: boolean;
}

export interface InsuranceQuote {
  ship_id: number;
  product_id: number;
  product_name: string;
  insurer_name: string;
  declared_value: string;
  rate_percent: string;
  premium: string;
  currency: string;
}

export type ShipInsuranceStatus = "quoted" | "active" | "claimed" | "cancelled";

export interface ShipInsurance {
  id: number;
  organization_id: number;
  ship_id: number;
  product_id: number;
  declared_value: string;
  rate_percent: string;
  premium: string;
  currency: string;
  status: ShipInsuranceStatus;
  policy_number?: string | null;
  activated_at?: string | null;
  cancelled_at?: string | null;
  created_at: string;
}
