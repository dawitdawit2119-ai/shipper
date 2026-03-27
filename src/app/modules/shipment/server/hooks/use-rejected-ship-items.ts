"use client";

import { useQuery } from "@tanstack/react-query";
import { shipmentApi } from "@/app/modules/shipment/server/api/shipment.api";
import type { ShipItem } from "@/lib/zod/shipment.schema";

type RejectedShipItemsResponse = {
  status: boolean;
  message?: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ShipItem[];
};

export function useRejectedShipItems(params?: {
  page?: number;
  per_page?: number;
  ship_id?: number;
}) {
  return useQuery<RejectedShipItemsResponse>({
    queryKey: ["rejected-ship-items", params],
    queryFn: () => shipmentApi.getRejectedShipItems(params),
    enabled: !!params?.ship_id,
    staleTime: 30000,
    refetchOnWindowFocus: false,
  });
}
