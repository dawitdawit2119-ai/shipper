/** Static-export friendly routes (no dynamic segments; ids go in the query). */
export const FINANCE_PATH = "/dashboard/finance";

export function invoiceHref(id: number): string {
  return `${FINANCE_PATH}/invoice?id=${id}`;
}

export function shipmentHref(shipId: number): string {
  return `/dashboard/shipments/placeholder?id=${shipId}`;
}
