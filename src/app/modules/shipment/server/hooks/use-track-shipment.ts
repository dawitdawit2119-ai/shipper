"use client";

import { useQuery } from "@tanstack/react-query";
import { shipmentApi } from "@/app/modules/shipment/server/api/shipment.api";

/**
 * GPS tracking (trucks + location logs). The backend only serves it while the ship is
 * active (accepted_by_shipper, allocated, ready_for_pickup, in_transit), so pass
 * `enabled = isTrackableShipStatus(status)`.
 */
export function useTrackShipment(shipId: number | null, enabled = true) {
    return useQuery({
        queryKey: ["shipment-tracking", shipId],
        queryFn: () => shipmentApi.trackForShipper(shipId!),
        enabled: shipId !== null && shipId !== undefined && enabled,
        retry: false,
    });
}
