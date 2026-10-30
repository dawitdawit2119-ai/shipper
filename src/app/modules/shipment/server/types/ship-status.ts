/**
 * Ship / ship item status rules, mirrored from the backend
 * (platform-backend src/domain/ship_status.py and src/domain/enums/ship*.py).
 *
 * After acceptance the ship status is derived from its items:
 *   accepted_by_shipper -> allocated (all commissions paid)
 *   -> ready_for_pickup (every item has a truck + driver)
 *   -> in_transit (any item picked up / delivered) -> completed (all delivered)
 */

export const SHIP_STATUSES = [
  "created",
  "price_requested",
  "priced",
  "accepted_by_shipper",
  "rejected_by_shipper",
  "allocated",
  "ready_for_pickup",
  "in_transit",
  "delivered",
  "completed",
] as const;

export type ShipStatus = (typeof SHIP_STATUSES)[number];

/** Accepted and being executed (backend ACTIVE_SHIP_STATUSES). */
export const ACTIVE_SHIP_STATUSES: readonly ShipStatus[] = [
  "accepted_by_shipper",
  "allocated",
  "ready_for_pickup",
  "in_transit",
];

/** GPS tracking + share-tracking are available in these (backend TRACKABLE_SHIP_STATUSES). */
export const TRACKABLE_SHIP_STATUSES = ACTIVE_SHIP_STATUSES;

/** The progress steps a ship goes through (the backend never sets `delivered` on a ship). */
export const SHIP_PROGRESS_STEPS: readonly ShipStatus[] = [
  "created",
  "price_requested",
  "priced",
  "accepted_by_shipper",
  "allocated",
  "ready_for_pickup",
  "in_transit",
  "completed",
];

export const SHIP_ITEM_STATUSES = [
  "created",
  "priced",
  "accepted_by_shipper",
  "rejected_by_shipper",
  "started",
  "picked_up",
  "delivered",
] as const;

export type ShipItemStatus = (typeof SHIP_ITEM_STATUSES)[number];

export function isActiveShipStatus(status?: string | null): boolean {
  return !!status && (ACTIVE_SHIP_STATUSES as readonly string[]).includes(status);
}

export function isTrackableShipStatus(status?: string | null): boolean {
  return !!status && (TRACKABLE_SHIP_STATUSES as readonly string[]).includes(status);
}

/** Milestones / ETA stay readable after completion. */
export function hasTrackingHistory(status?: string | null): boolean {
  return isTrackableShipStatus(status) || status === "completed";
}

export type StatusBadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "success"
  | "warning";

export function shipStatusVariant(status?: string | null): StatusBadgeVariant {
  switch (status) {
    case "completed":
    case "delivered":
      return "success";
    case "rejected_by_shipper":
      return "destructive";
    case "in_transit":
    case "ready_for_pickup":
      return "warning";
    case "accepted_by_shipper":
    case "allocated":
    case "price_requested":
    case "priced":
      return "default";
    default:
      return "secondary";
  }
}

export function shipItemStatusVariant(status?: string | null): StatusBadgeVariant {
  switch (status) {
    case "delivered":
      return "success";
    case "rejected_by_shipper":
      return "destructive";
    case "picked_up":
      return "warning";
    case "started":
    case "accepted_by_shipper":
      return "default";
    default:
      return "secondary";
  }
}
