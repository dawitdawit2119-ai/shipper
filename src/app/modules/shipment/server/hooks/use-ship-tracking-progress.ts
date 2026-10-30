"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { trackingApi } from "../api/tracking.api";
import type { ShareTrackingPayload } from "../types/tracking.types";

export const trackingKeys = {
  milestones: (shipId: number | null) => ["ship-milestones", shipId] as const,
  eta: (shipId: number | null) => ["ship-eta", shipId] as const,
};

const REFRESH_MS = 60 * 1000;

export function useShipMilestones(shipId: number | null, enabled = true, live = false) {
  return useQuery({
    queryKey: trackingKeys.milestones(shipId),
    queryFn: () => trackingApi.milestones(shipId!),
    enabled: !!shipId && enabled,
    refetchInterval: live ? REFRESH_MS : false,
    retry: false,
  });
}

export function useShipEta(shipId: number | null, enabled = true, live = false) {
  return useQuery({
    queryKey: trackingKeys.eta(shipId),
    queryFn: () => trackingApi.eta(shipId!),
    enabled: !!shipId && enabled,
    refetchInterval: live ? REFRESH_MS : false,
    retry: false,
  });
}

export function useShareTracking() {
  return useMutation({
    mutationFn: (v: { shipId: number; payload: ShareTrackingPayload }) =>
      trackingApi.share(v.shipId, v.payload),
  });
}
