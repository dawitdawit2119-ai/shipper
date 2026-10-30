import {
  apiFetch,
  toQuery,
  type CudResponse,
  type Paginated,
} from "@/app/modules/dashboard/server/api/api-fetch";
import type {
  Claim,
  ClaimCreatePayload,
  ClaimListParams,
  ClaimUpdatePayload,
  Incident,
  IncidentAttachment,
  IncidentCreatePayload,
  IncidentListParams,
} from "../types/claims.types";

function unwrap<T>(res: CudResponse<T>): T {
  if (res.result === null || res.result === undefined) {
    throw new Error(res.error_message || "Empty response");
  }
  return res.result;
}

export const incidentsApi = {
  /** GET /incidents */
  list(params: IncidentListParams = {}): Promise<Paginated<Incident>> {
    return apiFetch(`/incidents${toQuery(params)}`);
  },

  /** GET /incidents/{id} */
  get(id: number): Promise<Incident> {
    return apiFetch(`/incidents/${id}`);
  },

  /** POST /incidents */
  async create(payload: IncidentCreatePayload): Promise<Incident> {
    return unwrap(
      await apiFetch<CudResponse<Incident>>(`/incidents`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  },

  /** GET /incidents/{id}/attachments (with presigned URLs) */
  async listAttachments(id: number): Promise<IncidentAttachment[]> {
    const res = await apiFetch<{ items: IncidentAttachment[] }>(`/incidents/${id}/attachments`);
    return res.items ?? [];
  },

  /** POST /incidents/{id}/attachments (multipart: file, description?) */
  async uploadAttachment(
    id: number,
    file: File,
    description?: string,
  ): Promise<IncidentAttachment> {
    const fd = new FormData();
    fd.append("file", file);
    if (description) fd.append("description", description);
    return unwrap(
      await apiFetch<CudResponse<IncidentAttachment>>(`/incidents/${id}/attachments`, {
        method: "POST",
        body: fd,
      }),
    );
  },

  /** DELETE /incidents/{id}/attachments/{attachmentId} (204) */
  deleteAttachment(id: number, attachmentId: number): Promise<void> {
    return apiFetch<void>(`/incidents/${id}/attachments/${attachmentId}`, { method: "DELETE" });
  },
};

export const claimsApi = {
  /** GET /claims */
  list(params: ClaimListParams = {}): Promise<Paginated<Claim>> {
    return apiFetch(`/claims${toQuery(params)}`);
  },

  /** GET /claims/{id} */
  get(id: number): Promise<Claim> {
    return apiFetch(`/claims/${id}`);
  },

  /** POST /claims (draft, or submitted when submit=true) */
  async create(payload: ClaimCreatePayload): Promise<Claim> {
    return unwrap(
      await apiFetch<CudResponse<Claim>>(`/claims`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    );
  },

  /** PATCH /claims/{id} (drafts only) */
  async update(id: number, payload: ClaimUpdatePayload): Promise<Claim> {
    return unwrap(
      await apiFetch<CudResponse<Claim>>(`/claims/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    );
  },

  /** POST /claims/{id}/submit */
  async submit(id: number): Promise<Claim> {
    return unwrap(await apiFetch<CudResponse<Claim>>(`/claims/${id}/submit`, { method: "POST" }));
  },
};
