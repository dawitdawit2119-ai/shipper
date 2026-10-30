"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { customsApi, demurrageApi, vaultApi } from "../api/operations.api";
import type {
  FreeTimeFields,
  ShipFreeTimeBulkRequest,
} from "../types/operations.types";

export const operationsKeys = {
  demurrage: ["demurrage"] as const,
  demurrageDashboard: (projectDays: number, includeClosed: boolean) =>
    ["demurrage", "dashboard", projectDays, includeClosed] as const,
  demurrageShip: (shipId: number, projectDays: number) =>
    ["demurrage", "ship", shipId, projectDays] as const,
  freeTime: (shipId: number) => ["demurrage", "free-time", shipId] as const,
  customsShip: (shipId: number) => ["customs", "ship", shipId] as const,
  vault: (shipId: number) => ["document-vault", shipId] as const,
};

const isId = (id: number | null | undefined): id is number =>
  typeof id === "number" && Number.isInteger(id) && id > 0;

/* --------------------------------------------------------------- demurrage */

export function useDemurrageDashboard(projectDays: number, includeClosed = false) {
  return useQuery({
    queryKey: operationsKeys.demurrageDashboard(projectDays, includeClosed),
    queryFn: () =>
      demurrageApi.dashboard({
        project_days: projectDays,
        include_closed: includeClosed || undefined,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useShipDemurrage(shipId: number | null, projectDays: number) {
  return useQuery({
    queryKey: operationsKeys.demurrageShip(shipId ?? 0, projectDays),
    queryFn: () =>
      demurrageApi.ship(shipId as number, { project_days: projectDays }),
    enabled: isId(shipId),
    placeholderData: keepPreviousData,
  });
}

export function useShipFreeTime(shipId: number | null, enabled = true) {
  return useQuery({
    queryKey: operationsKeys.freeTime(shipId ?? 0),
    queryFn: async () =>
      (await demurrageApi.shipFreeTime(shipId as number)).result ?? [],
    enabled: enabled && isId(shipId),
  });
}

export function useUpsertShipFreeTime(shipId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ShipFreeTimeBulkRequest) =>
      demurrageApi.upsertShipFreeTime(shipId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: operationsKeys.demurrage }),
  });
}

export function useUpdateContainerFreeTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      containerId,
      body,
    }: {
      containerId: number;
      body: FreeTimeFields;
    }) => demurrageApi.updateContainerFreeTime(containerId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: operationsKeys.demurrage }),
  });
}

/* ----------------------------------------------------------------- customs */

export function useShipCustoms(shipId: number | null) {
  return useQuery({
    queryKey: operationsKeys.customsShip(shipId ?? 0),
    queryFn: async () => (await customsApi.shipDeclarations(shipId as number)).items,
    enabled: isId(shipId),
  });
}

/* ------------------------------------------------------------ document vault */

export function useShipVault(shipId: number | null) {
  return useQuery({
    queryKey: operationsKeys.vault(shipId ?? 0),
    queryFn: () => vaultApi.list(shipId as number),
    enabled: isId(shipId),
  });
}

export function useDownloadShipVault() {
  return useMutation({
    mutationFn: ({
      shipId,
      trackingNumber,
    }: {
      shipId: number;
      trackingNumber?: string | null;
    }) => vaultApi.downloadZip(shipId, trackingNumber),
  });
}
