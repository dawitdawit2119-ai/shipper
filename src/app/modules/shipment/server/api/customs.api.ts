import { apiJson, apiJsonBody, buildQuery } from "./http";
import type {
  ClearingAgentListResponse,
  ShipClearingAgent,
} from "../types/customs.types";
import type { CudResponse } from "../types/tracking.types";

export const customsApi = {
  listClearingAgents(params: { page?: number; per_page?: number; name?: string } = {}) {
    return apiJson<ClearingAgentListResponse>(
      `/customs/clearing-agents${buildQuery({
        page: params.page,
        per_page: params.per_page ?? 50,
        name: params.name,
      })}`,
    );
  },

  async getShipClearingAgent(shipId: number): Promise<ShipClearingAgent | null> {
    const res = await apiJson<CudResponse<ShipClearingAgent | null>>(
      `/customs/ships/${shipId}/clearing-agent`,
    );
    return res?.result ?? null;
  },

  assign(shipId: number, clearingAgentOrganizationId: number) {
    return apiJsonBody<CudResponse<ShipClearingAgent>>(
      `/customs/ships/${shipId}/clearing-agent`,
      "PUT",
      { clearing_agent_organization_id: clearingAgentOrganizationId },
    );
  },

  unassign(shipId: number) {
    return apiJsonBody<CudResponse<ShipClearingAgent>>(
      `/customs/ships/${shipId}/clearing-agent`,
      "DELETE",
    );
  },
};
