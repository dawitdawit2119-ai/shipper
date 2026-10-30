import { apiFetch, toQuery } from "./api-fetch";
import type {
  DashboardPeriodParams,
  ShipperDashboard,
} from "../types/dashboard.types";

export const dashboardApi = {
  /** GET /api/v1/dashboards/shipper?date_from&date_to (default: last 30 days) */
  getShipperDashboard(params: DashboardPeriodParams = {}): Promise<ShipperDashboard> {
    return apiFetch<ShipperDashboard>(
      `/dashboards/shipper${toQuery({ date_from: params.date_from, date_to: params.date_to })}`,
    );
  },
};
