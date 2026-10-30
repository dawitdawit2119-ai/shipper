"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { shipTemplatesApi } from "../api/ship-templates.api";
import type {
  CreateShipFromTemplatePayload,
  SaveShipAsTemplatePayload,
  ShipTemplateListParams,
  ShipTemplateUpsertPayload,
} from "../types/ship-template.types";

export const templateKeys = {
  all: ["ship-templates"] as const,
  list: (params: ShipTemplateListParams) => ["ship-templates", "list", params] as const,
  detail: (id: number | null) => ["ship-templates", "detail", id] as const,
};

export function useShipTemplates(params: ShipTemplateListParams = {}) {
  return useQuery({
    queryKey: templateKeys.list(params),
    queryFn: () => shipTemplatesApi.list(params),
  });
}

export function useShipTemplate(id: number | null) {
  return useQuery({
    queryKey: templateKeys.detail(id),
    queryFn: () => shipTemplatesApi.get(id!),
    enabled: !!id,
  });
}

function onFail(fallbackKey: string) {
  return (error: Error) => toast.error(error.message || i18n.t(fallbackKey));
}

export function useCreateShipTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ShipTemplateUpsertPayload) => shipTemplatesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: templateKeys.all });
      toast.success(i18n.t("shipment:templates.created"));
    },
    onError: onFail("shipment:templates.save_failed"),
  });
}

export function useUpdateShipTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; payload: Partial<ShipTemplateUpsertPayload> }) =>
      shipTemplatesApi.update(v.id, v.payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: templateKeys.all });
      toast.success(i18n.t("shipment:templates.updated"));
    },
    onError: onFail("shipment:templates.save_failed"),
  });
}

export function useDeleteShipTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => shipTemplatesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: templateKeys.all });
      toast.success(i18n.t("shipment:templates.deleted"));
    },
    onError: onFail("shipment:templates.delete_failed"),
  });
}

export function useSaveShipAsTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { shipId: number; payload: SaveShipAsTemplatePayload }) =>
      shipTemplatesApi.fromShip(v.shipId, v.payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: templateKeys.all });
      toast.success(i18n.t("shipment:templates.saved_from_ship"));
    },
    onError: onFail("shipment:templates.save_failed"),
  });
}

export function useCreateShipFromTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { templateId: number; payload: CreateShipFromTemplatePayload }) =>
      shipTemplatesApi.createShip(v.templateId, v.payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: templateKeys.all });
      qc.invalidateQueries({ queryKey: ["shipments"] });
      qc.invalidateQueries({ queryKey: ["containers"] });
      toast.success(i18n.t("shipment:templates.ship_created"));
    },
    onError: onFail("shipment:templates.create_ship_failed"),
  });
}
