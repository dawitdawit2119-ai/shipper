import type { Money } from "../api/api-fetch";

// Mirrors src/api/schemas/dashboards.py (ShipperDashboardResponse). Every block may be null;
// the reason is then listed in `errors`.

export type Period = {
  date_from: string;
  date_to: string;
  timezone: string;
  generated_at: string;
};

export type KeyCount = { key: string | null; count: number };

export type CurrencyAmount = { currency: string; amount: Money };

export type OnTime = {
  delivered_items: number;
  on_time_items: number;
  on_time_rate: number | null;
  avg_hours_late_when_late: number | null;
};

export type RouteTransit = {
  origin: string | null;
  destination: string | null;
  route: string;
  delivered_items: number;
  measured_items: number;
  avg_transit_hours: number | null;
  median_transit_hours: number | null;
  on_time_rate: number | null;
};

export type LateItems = {
  open_items: number;
  past_delivery_date: number;
  past_delivery_date_ships: number;
};

export type EtaLate = { items_with_eta: number; eta_after_delivery_date: number };

export type InvoicesSummary = {
  outstanding_count: number;
  outstanding_amount: Money;
  overdue_count: number;
  overdue_amount: Money;
  due_next_7_days_count: number;
  due_next_7_days_amount: Money;
  next_due_date: string | null;
  issued_in_period_count: number;
  issued_in_period_amount: Money;
  paid_in_period_count: number;
  paid_in_period_amount: Money;
};

export type DemurrageSummary = {
  open_containers: number;
  accruing_containers: number;
  warning_containers: number;
  projection_date: string;
  charges_to_date: CurrencyAmount[];
  projected_charges: CurrencyAmount[];
  truncated: boolean;
};

export type CustomsSummary = {
  total: number;
  held: number;
  released: number;
  in_progress: number;
  by_status: KeyCount[];
};

export type ShipperShips = {
  by_status: KeyCount[];
  total: number;
  created_in_period: number;
  completed_in_period: number;
};

export type ShipperShipments = {
  ships: ShipperShips | null;
  items_by_status: KeyCount[] | null;
};

export type InTransitItem = {
  ship_item_id: number;
  ship_id: number;
  tracking_number: string;
  origin: string | null;
  destination: string | null;
  status: string | null;
  delivery_date: string | null;
  eta: string | null;
  remaining_km: number | null;
  late: boolean;
};

export type ShipperLate = {
  past_delivery_date: LateItems | null;
  eta: EtaLate | null;
};

export type ShipperSpend = {
  accepted_items: number;
  freight: Money;
  returning_fees: Money;
  total: Money;
  currency: string;
};

export type ShipperDashboard = {
  period: Period;
  shipments: ShipperShipments | null;
  in_transit: InTransitItem[] | null;
  late: ShipperLate | null;
  delivered: OnTime | null;
  spend: ShipperSpend | null;
  invoices: InvoicesSummary | null;
  demurrage: DemurrageSummary | null;
  customs: CustomsSummary | null;
  transit_by_route: RouteTransit[] | null;
  errors: string[];
};

export type DashboardPeriodParams = {
  date_from?: string; // YYYY-MM-DD (Africa/Addis_Ababa local date, inclusive)
  date_to?: string;
};
