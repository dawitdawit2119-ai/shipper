"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { customsApi } from "../api/customs.api";

export const customsKeys = {
  agents: (name?: string) => ["clearing-agents", name ?? ""] as const,
  shipAgent: (shipId: number | null) => ["ship-clearing-agent", shipId] as const,
};

export function useClearingAgents(name?: string, enabled = true) {
  return useQuery({
    queryKey: customsKeys.agents(name),
    queryFn: () => customsApi.listClearingAgents({ name: name || undefined }),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useShipClearingAgent(shipId: number | null) {
  return useQuery({
    queryKey: customsKeys.shipAgent(shipId),
    queryFn: () => customsApi.getShipClearingAgent(shipId!),
    enabled: !!shipId,
    retry: false,
  });
}

export function useAssignClearingAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { shipId: number; agentId: number }) => customsApi.assign(v.shipId, v.agentId),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: customsKeys.shipAgent(v.shipId) });
      toast.success(i18n.t("shipment:clearing_agent.assigned"));
    },
    onError: (error: Error) => {
      toast.error(error.message || i18n.t("shipment:clearing_agent.failed"));
    },
  });
}

export function useUnassignClearingAgent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (shipId: number) => customsApi.unassign(shipId),
    onSuccess: (_d, shipId) => {
      qc.invalidateQueries({ queryKey: customsKeys.shipAgent(shipId) });
      toast.success(i18n.t("shipment:clearing_agent.unassigned"));
    },
    onError: (error: Error) => {
      toast.error(error.message || i18n.t("shipment:clearing_agent.failed"));
    },
  });
}
