"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { claimsApi } from "../api/claims.api";
import type {
  ClaimCreatePayload,
  ClaimListParams,
  ClaimUpdatePayload,
} from "../types/claims.types";

export const claimKeys = {
  all: ["claims"] as const,
  list: (params: ClaimListParams) => ["claims", "list", params] as const,
  detail: (id: number) => ["claims", "detail", id] as const,
};

export function useClaims(params: ClaimListParams = {}, enabled = true) {
  return useQuery({
    queryKey: claimKeys.list(params),
    queryFn: () => claimsApi.list(params),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useCreateClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ClaimCreatePayload) => claimsApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: claimKeys.all }),
  });
}

export function useUpdateClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ClaimUpdatePayload }) =>
      claimsApi.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: claimKeys.all }),
  });
}

export function useSubmitClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => claimsApi.submit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: claimKeys.all }),
  });
}
