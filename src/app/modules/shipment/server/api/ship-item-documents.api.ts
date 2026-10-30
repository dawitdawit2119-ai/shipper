import { authFetch, toApiError } from "@/lib/api-client";
import type { ShipItemDocument } from "../types/ship-item-document";

const API_PATH = "/ship-item";

/** Request through the shared authFetch (single-flight refresh); throws ApiError. */
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await authFetch(endpoint, options);
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return {} as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export const shipItemDocumentsApi = {
  /**
   * List all document metadata for a ship item (shipper).
   * GET /api/v1/ship-item/{ship_item_id}/documents/shipper
   * @param shipItemId - Ship item ID
   * @param containerId - Optional filter by container ID
   */
  list(shipItemId: number, containerId?: number): Promise<ShipItemDocument[]> {
    console.log(
      `[shipItemDocumentsApi.list] shipItemId: ${shipItemId}, containerId: ${containerId}`,
    );
    const params = new URLSearchParams();
    if (containerId != null) {
      params.append("container_id", containerId.toString());
    }

    const queryString = params.toString();
    const endpoint = queryString
      ? `${API_PATH}/${shipItemId}/documents/shipper?${queryString}`
      : `${API_PATH}/${shipItemId}/documents/shipper`;

    return apiRequest<ShipItemDocument[]>(endpoint);
  },

  upload(
    shipItemId: number,
    payload: { document_type: string; file: File },
  ): Promise<ShipItemDocument> {
    const formData = new FormData();
    formData.append("document_type", payload.document_type);
    formData.append("file", payload.file);

    // Use the shipper-scoped endpoint (matches list permissions)
    return apiRequest(`${API_PATH}/${shipItemId}/documents/shipper`, {
      method: "POST",
      body: formData,
    });
  },

  async get(
    shipItemId: number,
    documentId: number,
    containerId?: number,
  ): Promise<{
    id: number;
    document_type: string;
    presigned_url: string;
  }> {
    // Re-implementing get to use the allowed list/shipper endpoint
    // to avoid the 403 Forbidden error on the direct direct document ID endpoint.
    console.log(
      `[shipItemDocumentsApi.get] shipItemId: ${shipItemId}, documentId: ${documentId}, containerId: ${containerId}`,
    );
    const documents = await this.list(shipItemId, containerId);
    const doc = documents.find((d) => d.id === documentId);

    if (!doc) {
      console.error(
        `[shipItemDocumentsApi.get] Document ${documentId} not found in shipper list for shipItem ${shipItemId}`,
      );
      throw new Error("Document not found");
    }

    if (!doc.presigned_url) {
      console.error(
        `[shipItemDocumentsApi.get] Document ${documentId} found but no presigned_url available`,
      );
      throw new Error("Presigned URL not available for this document");
    }

    return {
      id: doc.id,
      document_type: doc.document_type,
      presigned_url: doc.presigned_url,
    };
  },

  update(
    shipItemId: number,
    documentId: number,
    payload: { document_type: string; file: File },
  ): Promise<ShipItemDocument> {
    const formData = new FormData();
    formData.append("document_type", payload.document_type);
    formData.append("file", payload.file);

    return apiRequest(`${API_PATH}/${shipItemId}/documents/${documentId}`, {
      method: "PATCH",
      body: formData,
    });
  },

  delete(shipItemId: number, documentId: number): Promise<void> {
    return apiRequest(`${API_PATH}/${shipItemId}/documents/${documentId}`, {
      method: "DELETE",
    });
  },

  /**
   * Upload a Proof of Payment that covers one or more ship items.
   * Upload endpoint is bulk (ship item ids in form-data):
   * POST /api/v1/ship-item/documents/
   *
   * (Note: list/get also use singular /ship-item/... in this codebase.)
   */
  uploadProofOfPayment(payload: {
    shipItemIds: number[];
    file: File;
  }): Promise<ShipItemDocument> {
    const formData = new FormData();
    payload.shipItemIds.forEach((id) => {
      formData.append("ship_item_ids", id.toString());
    });
    formData.append("document_type", "proof_of_payment");
    formData.append("file", payload.file);

    return apiRequest<ShipItemDocument>(`/ship-item/documents/`, {
      method: "POST",
      body: formData,
    });
  },
};
