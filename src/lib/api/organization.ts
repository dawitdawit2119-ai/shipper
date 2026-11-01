import { authFetch, extractErrorMessage, isApiError } from "@/lib/api-client";
import type { DeclaredFields, VerificationSummary } from "@/components/verification/types";

type ApiResult<T> = { data: T; status: number; error?: undefined } | { data?: undefined; error: string; status: number };

type ApiSuccessResponse<T> = T | { items: T[] } | T[];

export interface OrganizationDocument {
  id: number;
  document_type: string;
  file_path: string;
  file_ext?: string | null;
  presigned_url?: string; // Pre-signed URL when fetched via GET /{id}/get
  truck_id?: number | null;
  driver_id?: number | null;
  organization_id?: number;
  entity_type?: string;
  status?: string;
  rejection_reason?: string | null;
  expired_at?: string | null;
  deleted?: boolean;
  created_at?: string;
  updated_at?: string;
  /** Verification summary (document-verification contract §5); absent on old uploads. */
  verification?: VerificationSummary | null;
}

export interface CreateOrganizationDocumentRequest {
  file: File;
  document_type: string;
  declared_fields?: DeclaredFields;
}

export interface UpdateOrganizationDocumentRequest {
  document_type?: string;
  file?: File; // Optional file for overwrite
  /** Sent as one multipart field `declared_fields` (JSON string). */
  declared_fields?: DeclaredFields;
}

export interface OrganizationDocumentListResponse {
  items: OrganizationDocument[];
  total?: number;
}

/** Runs a request through authFetch and returns the legacy `{ data } | { error }` shape. */
async function send<T>(
  endpoint: string,
  init: RequestInit,
  fallbackError: string,
): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await authFetch(endpoint, init);
  } catch (err) {
    return { error: isApiError(err) ? err.message : fallbackError, status: 0 };
  }
  const status = response.status;
  const text = response.status === 204 ? "" : await response.text();
  if (text.trim().startsWith("<!DOCTYPE") || text.trim().startsWith("<html")) {
    return { error: `API endpoint not found: ${endpoint}`, status };
  }
  let body: unknown = undefined;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  if (!response.ok) {
    return { error: extractErrorMessage(body) || fallbackError, status };
  }
  return { data: body as T, status };
}

function appendDeclaredFields(formData: FormData, declared?: DeclaredFields) {
  if (declared && Object.keys(declared).length > 0) {
    formData.append("declared_fields", JSON.stringify(declared));
  }
}

export const organizationApi = {
  /**
   * Upload a document for the organization
   * POST /api/v1/organization/documents
   */
  uploadDocument: async (
    file: File,
    documentType: string,
    declaredFields?: DeclaredFields,
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    // Convert to lowercase as backend expects lowercase enum values
    formData.append("document_type", documentType.toLowerCase());
    appendDeclaredFields(formData, declaredFields);

    return send<OrganizationDocument>(
      "/organization/documents",
      { method: "POST", body: formData },
      "Failed to upload document",
    );
  },

  /**
   * List all documents for the organization
   * GET /api/v1/organization/documents/list
   */
  listDocuments: async () => {
    const result = await send<ApiSuccessResponse<OrganizationDocument>>(
      "/organization/documents/list",
      { method: "GET" },
      "Failed to get documents",
    );
    if (result.error !== undefined) return result;

    // API might return array directly or wrapped in object
    const successResult = result.data;
    const items = Array.isArray(successResult)
      ? successResult
      : successResult && typeof successResult === "object" && "items" in successResult
        ? (successResult as { items: OrganizationDocument[] }).items
        : [];
    return { data: items as OrganizationDocument[], status: result.status };
  },

  /**
   * Get a document with pre-signed URL
   * GET /api/v1/organization/documents/{document_id}/get
   */
  getDocument: async (documentId: string | number) =>
    send<OrganizationDocument>(
      `/organization/documents/${documentId}/get`,
      { method: "GET" },
      "Failed to get document",
    ),

  /**
   * Update document metadata (and optionally overwrite file). This is the re-upload path:
   * declared fields are sent too so the verification checks re-run.
   * PATCH /api/v1/organization/documents/{document_id}/update
   */
  updateDocument: async (
    documentId: string | number,
    data: UpdateOrganizationDocumentRequest,
  ) => {
    const formData = new FormData();

    if (data.document_type) {
      // Convert to lowercase as backend expects lowercase enum values
      formData.append("document_type", data.document_type.toLowerCase());
    }
    if (data.file) {
      formData.append("file", data.file);
    }
    appendDeclaredFields(formData, data.declared_fields);

    return send<OrganizationDocument>(
      `/organization/documents/${documentId}/update`,
      { method: "PATCH", body: formData },
      "Failed to update document",
    );
  },

  /**
   * Delete a document
   * DELETE /api/v1/organization/documents/{document_id}/delete
   */
  deleteDocument: async (documentId: string | number) => {
    const result = await send<unknown>(
      `/organization/documents/${documentId}/delete`,
      { method: "DELETE" },
      "Failed to delete document",
    );
    if (result.error !== undefined) return result;
    return { data: { success: true }, status: result.status };
  },
};
