"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchJson } from "@/lib/api-client";
import {
  verificationChecksReady,
  type VerificationSubjectType,
  type VerificationSummary,
} from "./types";

/** GET /verifications/subject/{subject_type}/{subject_id} (owner org only). */
export function fetchSubjectVerification(
  subjectType: VerificationSubjectType,
  subjectId: number,
): Promise<VerificationSummary | null> {
  return apiFetchJson<VerificationSummary | null>(
    `/verifications/subject/${subjectType}/${subjectId}`,
  ).then((data) => (data && typeof data === "object" ? data : null));
}

/** Poll delays (ms). They add up to ~30 s, after which we stop and show "still checking". */
const POLL_DELAYS_MS = [1000, 1500, 2500, 4000, 6000, 7000, 8000];

/**
 * Verification summary for a freshly uploaded document.
 * Uses the summary returned by the upload when its checks already ran; otherwise polls the
 * uploader endpoint with backoff until checks are available, an error occurs, or ~30 s pass.
 */
export function useVerificationResult({
  subjectType,
  subjectId,
  initial,
  uploadKey,
  enabled = true,
}: {
  subjectType: VerificationSubjectType;
  subjectId: number | null | undefined;
  initial?: VerificationSummary | null;
  /** Changes on every (re-)upload so an earlier result for the same subject is never reused. */
  uploadKey?: string | number;
  enabled?: boolean;
}) {
  const initialReady = verificationChecksReady(initial);
  const queryClient = useQueryClient();
  const queryKey = ["verification", subjectType, subjectId, uploadKey ?? null];
  const query = useQuery({
    queryKey,
    queryFn: () => fetchSubjectVerification(subjectType, subjectId as number),
    enabled: enabled && !!subjectId && !initialReady,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 60_000,
    refetchInterval: (q) => {
      if (q.state.status === "error") return false;
      if (verificationChecksReady(q.state.data)) return false;
      const attempt = q.state.dataUpdateCount;
      return attempt < POLL_DELAYS_MS.length ? POLL_DELAYS_MS[attempt] : false;
    },
  });

  const polled = query.data ?? null;
  const verification = initialReady ? initial! : polled ?? initial ?? null;
  const ready = verificationChecksReady(verification);
  // The fetch count lives on the cached query state, not on the observer result.
  const attempts = queryClient.getQueryState(queryKey)?.dataUpdateCount ?? 0;
  const gaveUp =
    !ready && (query.isError || (attempts >= POLL_DELAYS_MS.length && !query.isFetching));
  const checking = !ready && !gaveUp && enabled && !!subjectId;

  return { verification, ready, checking, gaveUp };
}
