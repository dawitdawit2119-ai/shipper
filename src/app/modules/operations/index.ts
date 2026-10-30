/** Per-ship components to embed (e.g. in the shipment detail page). */
export { ShipCustomsCard } from "./ui/components/customs/ship-customs-card";
export { ShipDemurrageCard } from "./ui/components/demurrage/ship-demurrage-card";
export { ShipDocumentVaultCard } from "./ui/components/vault/ship-document-vault-card";

export const OPERATIONS_ROUTES = {
  demurrage: "/dashboard/operations/demurrage",
  customs: (shipId?: number) =>
    `/dashboard/operations/customs${shipId ? `?ship=${shipId}` : ""}`,
  documents: (shipId?: number) =>
    `/dashboard/operations/documents${shipId ? `?ship=${shipId}` : ""}`,
} as const;
