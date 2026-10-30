import { apiJson, buildQuery } from "./http";
import type {
  ContractRateListResponse,
  PriceEstimate,
  PriceEstimateParams,
} from "../types/pricing.types";

export const pricingApi = {
  /** GET /pricing/estimate — instant estimate before (or without) a ship */
  estimate(params: PriceEstimateParams): Promise<PriceEstimate> {
    return apiJson<PriceEstimate>(
      `/pricing/estimate${buildQuery({
        origin: params.origin,
        destination: params.destination,
        container_size: params.container_size,
        container_count: params.container_count,
        weights: params.weights,
        is_returning: params.is_returning,
        truck_type: params.truck_type,
      })}`,
    );
  },

  /** GET /pricing/estimate/ship/{id} — estimate from the ship's real containers */
  estimateForShip(shipId: number): Promise<PriceEstimate> {
    return apiJson<PriceEstimate>(`/pricing/estimate/ship/${shipId}`);
  },

  /** GET /pricing/contract-rates — the shipper's active contract rates */
  contractRates(params: { page?: number; per_page?: number } = {}): Promise<ContractRateListResponse> {
    return apiJson<ContractRateListResponse>(
      `/pricing/contract-rates${buildQuery({ page: params.page, per_page: params.per_page ?? 100 })}`,
    );
  },
};
