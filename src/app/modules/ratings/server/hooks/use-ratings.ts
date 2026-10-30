"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ratingsApi } from "../api/ratings.api";
import type { RatingCreatePayload } from "../types/ratings.types";

export const ratingKeys = {
  all: ["ratings"] as const,
  pending: ["ratings", "pending"] as const,
  given: (page: number) => ["ratings", "given", page] as const,
  received: (page: number) => ["ratings", "received", page] as const,
  summary: (orgId: number) => ["ratings", "summary", orgId] as const,
};

export function usePendingRatings() {
  return useQuery({ queryKey: ratingKeys.pending, queryFn: () => ratingsApi.pending() });
}

export function useRatingsGiven(page = 1, enabled = true) {
  return useQuery({
    queryKey: ratingKeys.given(page),
    queryFn: () => ratingsApi.given(page),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useRatingsReceived(page = 1, enabled = true) {
  return useQuery({
    queryKey: ratingKeys.received(page),
    queryFn: () => ratingsApi.received(page),
    placeholderData: (prev) => prev,
    enabled,
  });
}

export function useOrganizationRatingSummary(organizationId: number | null | undefined) {
  return useQuery({
    queryKey: ratingKeys.summary(organizationId ?? 0),
    queryFn: () => ratingsApi.summary(organizationId!),
    enabled: !!organizationId,
    staleTime: 5 * 60_000,
  });
}

export function useCreateRating() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: RatingCreatePayload) => ratingsApi.create(payload),
    onSettled: () => qc.invalidateQueries({ queryKey: ratingKeys.all }),
  });
}
