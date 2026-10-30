"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { incidentsApi } from "../api/claims.api";
import type { IncidentCreatePayload, IncidentListParams } from "../types/claims.types";

export const incidentKeys = {
  all: ["incidents"] as const,
  list: (params: IncidentListParams) => ["incidents", "list", params] as const,
  detail: (id: number) => ["incidents", "detail", id] as const,
  attachments: (id: number) => ["incidents", "attachments", id] as const,
};

export function useIncidents(params: IncidentListParams = {}) {
  return useQuery({
    queryKey: incidentKeys.list(params),
    queryFn: () => incidentsApi.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useIncident(id: number | null) {
  return useQuery({
    queryKey: incidentKeys.detail(id ?? 0),
    queryFn: () => incidentsApi.get(id!),
    enabled: !!id,
  });
}

export function useIncidentAttachments(id: number | null) {
  return useQuery({
    queryKey: incidentKeys.attachments(id ?? 0),
    queryFn: () => incidentsApi.listAttachments(id!),
    enabled: !!id,
    // presigned URLs expire; refresh them when the user comes back
    staleTime: 4 * 60_000,
  });
}

export function useReportIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: IncidentCreatePayload) => incidentsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: incidentKeys.all });
    },
  });
}

export function useUploadIncidentAttachment(incidentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, description }: { file: File; description?: string }) =>
      incidentsApi.uploadAttachment(incidentId, file, description),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: incidentKeys.attachments(incidentId) });
      qc.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      qc.invalidateQueries({ queryKey: ["incidents", "list"] });
    },
  });
}

export function useDeleteIncidentAttachment(incidentId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attachmentId: number) => incidentsApi.deleteAttachment(incidentId, attachmentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: incidentKeys.attachments(incidentId) });
      qc.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      qc.invalidateQueries({ queryKey: ["incidents", "list"] });
    },
  });
}
