"use client";

import { useQuery } from "@tanstack/react-query";
import { pricingApi } from "../api/pricing.api";
import type { PriceEstimateParams } from "../types/pricing.types";

export const pricingKeys = {
  estimate: (params: PriceEstimateParams | null) => ["pricing-estimate", params] as const,
  shipEstimate: (shipId: number | null) => ["pricing-estimate-ship", shipId] as const,
  contractRates: ["contract-rates"] as const,
};

/** Ad-hoc estimate (create-shipment flow). Pass null to disable. */
export function usePriceEstimate(params: PriceEstimateParams | null) {
  return useQuery({
    queryKey: pricingKeys.estimate(params),
    queryFn: () => pricingApi.estimate(params!),
    enabled:
      !!params &&
      !!params.origin &&
      !!params.destination &&
      params.origin !== params.destination &&
      params.container_count > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

/** Estimate from an existing ship's containers. */
export function useShipPriceEstimate(shipId: number | null, enabled = true) {
  return useQuery({
    queryKey: pricingKeys.shipEstimate(shipId),
    queryFn: () => pricingApi.estimateForShip(shipId!),
    enabled: !!shipId && enabled,
    staleTime: 60 * 1000,
    retry: false,
  });
}

export function useContractRates(enabled = true) {
  return useQuery({
    queryKey: pricingKeys.contractRates,
    queryFn: () => pricingApi.contractRates(),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}
