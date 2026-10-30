import { apiGet, apiSend, buildQuery } from "../../lib/api";
import { downloadFile } from "../../lib/download-file";
import type {
  ContainerFreeTime,
  CustomsDeclaration,
  CustomsDeclarationListResponse,
  DemurrageDashboardResponse,
  FreeTimeFields,
  GenericCUDResponse,
  ShipFreeTimeBulkRequest,
  VaultListResponse,
} from "../types/operations.types";

export const demurrageApi = {
  dashboard(params: { project_days?: number; include_closed?: boolean } = {}) {
    return apiGet<DemurrageDashboardResponse>(
      `/demurrage/dashboard${buildQuery(params)}`,
    );
  },

  ship(shipId: number, params: { project_days?: number } = {}) {
    return apiGet<DemurrageDashboardResponse>(
      `/demurrage/ships/${shipId}${buildQuery(params)}`,
    );
  },

  shipFreeTime(shipId: number) {
    return apiGet<GenericCUDResponse<ContainerFreeTime[]>>(
      `/demurrage/ships/${shipId}/free-time`,
    );
  },

  upsertShipFreeTime(shipId: number, body: ShipFreeTimeBulkRequest) {
    return apiSend<GenericCUDResponse<ContainerFreeTime[]>>(
      `/demurrage/ships/${shipId}/free-time`,
      "PUT",
      body,
    );
  },

  updateContainerFreeTime(containerId: number, body: FreeTimeFields) {
    return apiSend<GenericCUDResponse<ContainerFreeTime>>(
      `/demurrage/containers/${containerId}/free-time`,
      "PATCH",
      body,
    );
  },
};

export const customsApi = {
  shipDeclarations(shipId: number) {
    return apiGet<CustomsDeclarationListResponse>(
      `/customs/ships/${shipId}/declarations`,
    );
  },

  declaration(declarationId: number) {
    return apiGet<CustomsDeclaration>(`/customs/declarations/${declarationId}`);
  },
};

export const vaultApi = {
  list(shipId: number) {
    return apiGet<VaultListResponse>(`/document-vault/ships/${shipId}`);
  },

  downloadZip(shipId: number, trackingNumber?: string | null) {
    return downloadFile({
      url: `/document-vault/ships/${shipId}/download`,
      fallbackFileName: `${trackingNumber || `ship_${shipId}`}_documents.zip`,
      mimeType: "application/zip",
    });
  },
};
