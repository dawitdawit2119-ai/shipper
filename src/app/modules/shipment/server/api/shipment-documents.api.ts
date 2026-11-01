import { authFetch, toApiError } from "@/lib/api-client";
import type { ShipmentDocument } from "../types/shipment-document";
import type { DeclaredFields } from "@/components/verification/types";

const API_PATH = "/ship";

type ShipmentDocumentListResponse = {
  status: boolean;
  message: string | null;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ShipmentDocument[];
};

/** Request through the shared authFetch; throws ApiError (status + code preserved). */
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await authFetch(endpoint, options);
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return {} as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export const shipmentDocumentsApi = {
  async list(shipId: number): Promise<ShipmentDocument[]> {
    const res = await apiRequest<ShipmentDocumentListResponse>(
      `${API_PATH}/${shipId}/documents/`,
    );
    return res.items ?? [];
  },

  async get(shipId: number, documentId: number): Promise<ShipmentDocument> {
    return apiRequest<ShipmentDocument>(`${API_PATH}/${shipId}/documents/${documentId}`);
  },

  /**
   * Upload a Bill of Lading / Packing List. The document starts PENDING until CS reviews it.
   * Uploading a type that already exists replaces the file and sends it back to PENDING
   * (only while the ship is `created`) — this is also the re-upload path.
   * `declared_fields` (BL number, container numbers, ...) is sent as ONE multipart field
   * holding a JSON string; the response carries an optional `verification` summary.
   */
  upload(
    shipId: number,
    payload: { document_type: string; file: File; declared_fields?: DeclaredFields },
  ): Promise<ShipmentDocument> {
    const fd = new FormData();
    fd.append("document_type", payload.document_type);
    fd.append("file", payload.file);
    if (payload.declared_fields && Object.keys(payload.declared_fields).length > 0) {
      fd.append("declared_fields", JSON.stringify(payload.declared_fields));
    }

    return apiRequest<ShipmentDocument>(`${API_PATH}/${shipId}/documents/`, {
      method: "POST",
      body: fd,
    });
  },

  delete(shipId: number, documentId: number): Promise<ShipmentDocument> {
    return apiRequest<ShipmentDocument>(`${API_PATH}/${shipId}/documents/${documentId}`, {
      method: "DELETE",
    });
  },
};
