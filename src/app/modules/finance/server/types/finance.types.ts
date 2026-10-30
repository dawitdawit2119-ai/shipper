/** Mirrors platform-backend src/api/schemas/finance.py (shipper_router). Decimals are strings. */

export const INVOICE_STATUSES = ["draft", "issued", "paid", "overdue"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type BillingCycle = "per_ship" | "monthly";

export type InvoiceLineType = "freight" | "returning_fee" | "insurance";

type Money = string | number;

export interface InvoiceLine {
  id: number;
  line_type: InvoiceLineType;
  ship_id: number;
  ship_item_id: number | null;
  ship_insurance_id: number | null;
  description: string;
  amount: Money;
  vat: Money;
  total: Money;
}

export interface Invoice {
  id: number;
  organization_id: number;
  invoice_number: string | null;
  billing_cycle: BillingCycle;
  ship_id: number | null;
  period_start: string | null;
  period_end: string | null;
  currency: string;
  subtotal: Money;
  vat: Money;
  /** Grand total (subtotal + VAT). */
  amount: Money;
  status: InvoiceStatus;
  credit_days: number;
  issued_at: string | null;
  due_date: string | null;
  paid_at: string | null;
  reference: string | null;
  created_at: string;
}

export interface InvoiceDetail extends Invoice {
  lines: InvoiceLine[];
}

export interface InvoiceListResponse {
  status: boolean;
  message?: string | null;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: Invoice[];
}

export interface InvoiceListParams {
  page?: number;
  per_page?: number;
  status?: InvoiceStatus;
}

export interface CreditTerms {
  shipper_id: number;
  credit_days: number;
  /** null = no limit enforced */
  credit_limit: Money | null;
  billing_cycle: BillingCycle;
  outstanding: Money;
  available_credit: Money | null;
}
