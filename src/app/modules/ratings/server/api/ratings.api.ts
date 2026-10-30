import {
  apiFetch,
  toQuery,
  type CudResponse,
  type Paginated,
} from "@/app/modules/dashboard/server/api/api-fetch";
import type {
  OrganizationRatingSummary,
  PendingRatingItem,
  Rating,
  RatingCreatePayload,
} from "../types/ratings.types";

export const ratingsApi = {
  /** POST /ratings (409 RATING_ALREADY_EXISTS, 400 SHIP_ITEM_NOT_DELIVERED) */
  async create(payload: RatingCreatePayload): Promise<Rating> {
    const res = await apiFetch<CudResponse<Rating>>(`/ratings`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (!res.result) throw new Error(res.error_message || "Empty response");
    return res.result;
  },

  /** GET /ratings/pending (delivered ship items I have not rated, latest 100) */
  async pending(): Promise<PendingRatingItem[]> {
    const res = await apiFetch<CudResponse<PendingRatingItem[]>>(`/ratings/pending`);
    return res.result ?? [];
  },

  /** GET /ratings/given */
  given(page = 1, perPage = 20): Promise<Paginated<Rating>> {
    return apiFetch(`/ratings/given${toQuery({ page, per_page: perPage })}`);
  },

  /** GET /ratings/received */
  received(page = 1, perPage = 20): Promise<Paginated<Rating>> {
    return apiFetch(`/ratings/received${toQuery({ page, per_page: perPage })}`);
  },

  /** GET /ratings/organizations/{id}/summary (aggregates + verified badge) */
  async summary(organizationId: number): Promise<OrganizationRatingSummary> {
    const res = await apiFetch<CudResponse<OrganizationRatingSummary>>(
      `/ratings/organizations/${organizationId}/summary`,
    );
    if (!res.result) throw new Error(res.error_message || "Empty response");
    return res.result;
  },
};
