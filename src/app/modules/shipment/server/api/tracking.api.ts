import { apiJson, apiJsonBody } from "./http";
import type {
  CudResponse,
  ShareTrackingPayload,
  ShareTrackingResult,
  ShipItemEta,
  ShipMilestone,
} from "../types/tracking.types";

export const trackingApi = {
  async milestones(shipId: number): Promise<ShipMilestone[]> {
    const res = await apiJson<CudResponse<ShipMilestone[]>>(
      `/tracking/shipper/ships/${shipId}/milestones`,
    );
    return res?.result ?? [];
  },

  async eta(shipId: number): Promise<ShipItemEta[]> {
    const res = await apiJson<CudResponse<ShipItemEta[]>>(`/tracking/shipper/ships/${shipId}/eta`);
    return res?.result ?? [];
  },

  /** POST /ship/{id}/share-tracking — SMS the public link (429 TRACKING_SHARE_RATE_LIMITED) */
  async share(shipId: number, payload: ShareTrackingPayload): Promise<ShareTrackingResult> {
    const res = await apiJsonBody<CudResponse<ShareTrackingResult>>(
      `/ship/${shipId}/share-tracking`,
      "POST",
      payload,
    );
    return res.result;
  },
};

/**
 * Public tracking page: backend PUBLIC_BASE_URL + /track/{tracking_number}.
 * PUBLIC_BASE_URL is the public web frontend; set NEXT_PUBLIC_PUBLIC_BASE_URL to the same
 * value (defaults to this app's origin).
 */
export function publicTrackingUrl(trackingNumber: string): string {
  const base =
    process.env.NEXT_PUBLIC_PUBLIC_BASE_URL ||
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${base.replace(/\/$/, "")}/track/${encodeURIComponent(trackingNumber)}`;
}
