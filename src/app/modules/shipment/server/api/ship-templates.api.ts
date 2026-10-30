import { apiJson, apiJsonBody, buildQuery } from "./http";
import type { CudResponse } from "../types/tracking.types";
import type {
  CreateShipFromTemplatePayload,
  CreateShipFromTemplateResult,
  SaveShipAsTemplatePayload,
  ShipTemplate,
  ShipTemplateListParams,
  ShipTemplateListResponse,
  ShipTemplateUpsertPayload,
} from "../types/ship-template.types";

const BASE = "/ship-templates";

export const shipTemplatesApi = {
  list(params: ShipTemplateListParams = {}) {
    return apiJson<ShipTemplateListResponse>(
      `${BASE}${buildQuery({
        page: params.page,
        per_page: params.per_page,
        name: params.name,
        origin: params.origin,
        destination: params.destination,
      })}`,
    );
  },

  get(id: number) {
    return apiJson<ShipTemplate>(`${BASE}/${id}`);
  },

  async create(payload: ShipTemplateUpsertPayload): Promise<ShipTemplate> {
    const res = await apiJsonBody<CudResponse<ShipTemplate>>(BASE, "POST", payload);
    return res.result;
  },

  async update(id: number, payload: Partial<ShipTemplateUpsertPayload>): Promise<ShipTemplate> {
    const res = await apiJsonBody<CudResponse<ShipTemplate>>(`${BASE}/${id}`, "PATCH", payload);
    return res.result;
  },

  async remove(id: number): Promise<void> {
    await apiJsonBody<void>(`${BASE}/${id}`, "DELETE");
  },

  async fromShip(shipId: number, payload: SaveShipAsTemplatePayload): Promise<ShipTemplate> {
    const res = await apiJsonBody<CudResponse<ShipTemplate>>(
      `${BASE}/from-ship/${shipId}`,
      "POST",
      payload,
    );
    return res.result;
  },

  async createShip(
    templateId: number,
    payload: CreateShipFromTemplatePayload,
  ): Promise<CreateShipFromTemplateResult> {
    const res = await apiJsonBody<CudResponse<CreateShipFromTemplateResult>>(
      `${BASE}/${templateId}/create-ship`,
      "POST",
      payload,
    );
    return res.result;
  },
};
