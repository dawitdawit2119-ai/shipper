import { toNumber } from "@/app/modules/shipment/server/api/http";

/** "12,345.00 ETB" — same style as the existing quote tables. */
export function formatMoney(value: unknown, currency = "ETB", fractionDigits = 2): string {
  const n = toNumber(value);
  return `${n.toLocaleString(undefined, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })} ${currency}`;
}

export function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== "";
}
