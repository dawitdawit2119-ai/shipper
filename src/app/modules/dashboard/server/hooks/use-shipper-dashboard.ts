"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "../api/dashboard.api";
import type { DashboardPeriodParams } from "../types/dashboard.types";

export function useShipperDashboard(params: DashboardPeriodParams) {
  return useQuery({
    queryKey: ["dashboard", "shipper", params.date_from ?? null, params.date_to ?? null],
    queryFn: () => dashboardApi.getShipperDashboard(params),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  });
}
