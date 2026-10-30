import type {
  Shipment,
  CreateShipmentPayload,
  UpdateShipmentPayload,
} from "@/app/modules/shipment/server/types/shipment.types";
import type {
  ShipmentListResponse,
  ShipmentCreateResponse,
  ShipItem,
  ShipperShipItemsItem,
} from "@/lib/zod/shipment.schema";
import { authFetch, toApiError, ApiError } from "@/lib/api-client";
import i18n from "@/i18n";
import { toBackendLocation } from "./http";

type ShipItemsListResponse = {
  status: boolean;
  message?: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ShipItem[];
};

type TransporterShipment = {
  id: number;
  ship_items: ShipItem[];
  [key: string]: unknown;
};

type ShipperShipItemsListResponse = {
  status: boolean;
  message?: string;
  total: number;
  page: number;
  per_page: number;
  pages: number;
  items: ShipperShipItemsItem[];
};

const API_PATH = "/ship";

/** Friendlier, translated messages for known backend error codes. */
function friendlyMessage(err: ApiError): string {
  switch (err.code) {
    case "MISSING_DOCUMENTS": {
      // "One or more required documents (Trade License, Authorized Contact Person Company ID) are missing or not approved."
      const docMatch = err.message.match(/\(([^)]+)\)/);
      if (docMatch && docMatch[1]) {
        const documents = docMatch[1].split(",").map((doc) => doc.trim());
        if (documents.length === 1) {
          return `Please upload the required document: ${documents[0]}`;
        }
        const lastDoc = documents.pop();
        return `Please upload the following required documents: ${documents.join(", ")}, and ${lastDoc}`;
      }
      return "Please upload all required documents. Some documents are missing or not approved.";
    }
    case "MISSING_SHIP_DOCUMENTS":
      return i18n.t("shipment:doc_review.missing_ship_documents_error");
    case "QUOTE_CHANGED":
      return i18n.t("shipment:quote.changed_error");
    case "DOCUMENT_NOT_APPROVED":
      return "One or more documents are pending approval. Please wait for approval or upload new documents.";
    case "INVALID_DOCUMENT":
      return "One or more documents are invalid. Please check and upload valid documents.";
    default:
      return err.message;
  }
}

/**
 * JSON request through the shared authFetch (token refresh on 401).
 * Throws ApiError — `status` and backend `code` are preserved for callers.
 */
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await authFetch(endpoint, options);

  if (!response.ok) {
    const err = await toApiError(response);
    if (process.env.NODE_ENV === "development") {
      console.error(`API Error [${endpoint}]: ${err.status} ${err.code ?? ""} ${err.message}`);
    }
    err.message = friendlyMessage(err);
    throw err;
  }

  if (response.status === 204) {
    return {} as T;
  }
  const text = await response.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

function normalizeLocation(value?: string): string | undefined {
  return toBackendLocation(value);
}

export const shipmentApi = {
  // Get all shipments with pagination and filters
  async getAll(params?: {
    page?: number;
    per_page?: number;
    origin?: string;
    destination?: string;
    status?: string;
  }): Promise<ShipmentListResponse> {
    const searchParams = new URLSearchParams();

    if (params?.page) searchParams.append("page", params.page.toString());
    if (params?.per_page)
      searchParams.append("per_page", params.per_page.toString());
    if (params?.origin)
      searchParams.append(
        "origin",
        normalizeLocation(params.origin) ?? params.origin,
      );

    if (params?.destination)
      searchParams.append(
        "destination",
        normalizeLocation(params.destination) ?? params.destination,
      );

    if (params?.status) searchParams.append("status", params.status);

    const query = searchParams.toString();
    const endpoint = query ? `${API_PATH}/?${query}` : `${API_PATH}/`;

    return apiRequest<ShipmentListResponse>(endpoint);
  },

  // Get single shipment by ID
  async getById(id: number): Promise<Shipment> {
    return apiRequest<Shipment>(`${API_PATH}/${id}`);
  },

  // Create shipment
  async create(data: CreateShipmentPayload): Promise<Shipment> {
    const normalizedOrigin = normalizeLocation(data.origin) ?? data.origin;
    const normalizedDestination =
      normalizeLocation(data.destination) ?? data.destination;
    const normalizedData: CreateShipmentPayload = {
      ...data,
      origin: normalizedOrigin as CreateShipmentPayload["origin"],
      destination:
        normalizedDestination as CreateShipmentPayload["destination"],
    };

    const response = await apiRequest<ShipmentCreateResponse>(`${API_PATH}/`, {
      method: "POST",
      body: JSON.stringify(normalizedData),
    });

    return response.result;
  },

  // Update shipment (PATCH)
  async update(id: number, data: UpdateShipmentPayload): Promise<Shipment> {
    const response = await apiRequest<ShipmentCreateResponse>(
      `${API_PATH}/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );

    return response.result;
  },

  // Delete shipment
  async delete(id: number): Promise<void> {
    await apiRequest<void>(`${API_PATH}/${id}`, {
      method: "DELETE",
    });
  },

  // Assign containers to shipment (bulk)
  async assignContainers(
    shipmentId: number,
    containerIds: number[],
  ): Promise<void> {
    if (!containerIds || containerIds.length === 0) {
      throw new Error("At least one container ID is required");
    }

    await apiRequest<{ status: boolean; success_message: string }>(
      `${API_PATH}/${shipmentId}/containers`,
      {
        method: "POST",
        body: JSON.stringify({ container_ids: containerIds }),
      },
    );
  },

  // Remove container from shipment
  async removeContainer(
    shipmentId: number,
    containerId: number,
  ): Promise<void> {
    await apiRequest<void>(
      `${API_PATH}/${shipmentId}/containers/${containerId}`,
      {
        method: "DELETE",
      },
    );
  },

  // Get price for selected containers
  async getPrice(
    shipmentId: number,
    containerIds: number[],
  ): Promise<{ price: number; currency?: string }> {
    // TODO: Replace with actual API endpoint when available
    // Example: POST /api/v1/ship/{shipmentId}/price
    // Body: { container_ids: [1, 2, 3] }

    return apiRequest<{ price: number; currency?: string }>(
      `${API_PATH}/${shipmentId}/price`,
      {
        method: "POST",
        body: JSON.stringify({ container_ids: containerIds }),
      },
    );
  },

  // Request price for a shipment
  async requestPrice(shipmentId: number): Promise<{
    status: boolean;
    error_message: string | null;
    success_message: string | null;
    result: string;
  }> {
    // Note: The endpoint has /ship/ship/ (double "ship") as per API spec
    // Full path: /api/v1/ship/ship/{shipmentId}/price-request
    // 400 MISSING_SHIP_DOCUMENTS until CS has approved both the Bill of Lading and the Packing List
    const endpoint = `${API_PATH}/ship/${shipmentId}/price-request`;

    const result = await apiRequest<{
      status: boolean;
      error_message: string | null;
      success_message: string | null;
      result: string;
    }>(endpoint, {
      method: "POST",
    });

    // The backend may return HTTP 200 with status: false and an error_message
    // (e.g., MISSING_DOCUMENTS). We need to throw so the mutation's onError fires.
    if (result.status === false && result.error_message) {
      throw new Error(result.error_message);
    }

    return result;
  },

  // Get ship items (priced items)
  async getShipItems(params?: {
    page?: number;
    per_page?: number;
    ship_id?: number;
    transporter_id?: number;
    status?: "created" | "accepted_by_shipper" | "rejected_by_shipper";
  }): Promise<ShipItemsListResponse> {
    const searchParams = new URLSearchParams();

    if (params?.page) searchParams.append("page", params.page.toString());
    if (params?.per_page)
      searchParams.append("per_page", params.per_page.toString());
    if (params?.ship_id)
      searchParams.append("ship_id", params.ship_id.toString());
    if (params?.transporter_id)
      searchParams.append("transporter_id", params.transporter_id.toString());
    if (params?.status) searchParams.append("status", params.status);

    const query = searchParams.toString();
    const endpoint = query ? `/ship-item/?${query}` : `/ship-item/`;

    return apiRequest<ShipItemsListResponse>(endpoint);
  },

  // Get ship by transporter (includes ship_items and containers)
  async getByTransporter(shipId: number): Promise<TransporterShipment> {
    return apiRequest<TransporterShipment>(`/ship/transporter/${shipId}`);
  },

  // Get ship items for shipper (grouped by transporter)
  async getShipItemsForShipper(params?: {
    page?: number;
    per_page?: number;
    ship_id?: number;
  }): Promise<ShipperShipItemsListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append("page", params.page.toString());
    if (params?.per_page)
      searchParams.append("per_page", params.per_page.toString());
    if (params?.ship_id)
      searchParams.append("ship_id", params.ship_id.toString());

    const query = searchParams.toString();
    const endpoint = query
      ? `/ship-item/shipper?${query}`
      : "/ship-item/shipper";
    return apiRequest<ShipperShipItemsListResponse>(endpoint);
  },

  // Get accepted ship items for a specific shipment
  async getAcceptedShipItems(shipId: number): Promise<ShipItem[]> {
    return apiRequest<ShipItem[]>(
      `${API_PATH}/${shipId}/list-accepted-ship-items`,
    );
  },

  // Get rejected ship items for a specific shipment
  async getRejectedShipItems(params?: {
    page?: number;
    per_page?: number;
    ship_id?: number;
  }): Promise<ShipItemsListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append("page", params.page.toString());
    if (params?.per_page)
      searchParams.append("per_page", params.per_page.toString());
    if (params?.ship_id)
      searchParams.append("ship_id", params.ship_id.toString());

    const query = searchParams.toString();
    const endpoint = query
      ? `/ship-item/rejected-items-for-shipper?${query}`
      : "/ship-item/rejected-items-for-shipper";
    return apiRequest<ShipItemsListResponse>(endpoint);
  },

  // Get single ship item by ID for shipper (with full container details)
  async getShipItemByIdForShipper(shipItemId: number): Promise<ShipItem> {
    return apiRequest<ShipItem>(`/ship-item/${shipItemId}/shipper`);
  },

  // Accept a transporter's quote for a shipment (old endpoint - kept for backward compatibility)
  async acceptShipItem(shipItemId: number): Promise<{
    status: boolean;
    message: string;
  }> {
    return apiRequest<{
      status: boolean;
      message: string;
    }>(`/ship-item/${shipItemId}/accept`, {
      method: "POST",
    });
  },

  // Accept a shipment by selecting ship items.
  // quoteHash = document_hash of the quote the shipper reviewed (GET /finance/shipper/ships/{id}/quote);
  // the backend answers 409 QUOTE_CHANGED when the quote changed since.
  async acceptShip(
    shipId: number,
    shipItemIds: number[],
    quoteHash?: string | null,
  ): Promise<{
    status: boolean;
    error_message: string | null;
    success_message: string | null;
    result: string;
  }> {
    return apiRequest<{
      status: boolean;
      error_message: string | null;
      success_message: string | null;
      result: string;
    }>(`/ship/ship/${shipId}/accept-ship`, {
      method: "POST",
      body: JSON.stringify({
        ship_item_ids: shipItemIds,
        ...(quoteHash ? { quote_hash: quoteHash } : {}),
      }),
    });
  },

  // Mark ship item as completed (PATCH /api/v1/ship-item/{id}/complete)
  async completeShipItem(shipItemId: number): Promise<string> {
    return apiRequest<string>(`/ship-item/${shipItemId}/complete`, {
      method: "PATCH",
    });
  },

  // Track shipment for shipper (GET /api/v1/ship/track-for-shipper/{ship_id})
  async trackForShipper(shipId: number) {
    return apiRequest<Record<string, unknown>>(
      `${API_PATH}/track-for-shipper/${shipId}`,
    );
  },
};
