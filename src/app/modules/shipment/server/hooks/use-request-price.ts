"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { shipmentApi } from "@/app/modules/shipment/server/api/shipment.api";
import { errorCode } from "@/app/modules/shipment/server/api/http";

interface UseRequestPriceOptions {
  onSuccess?: (shipmentId: number) => void;
  onError?: (error: Error, shipmentId: number) => void;
}

/** True when the price request failed because BL / Packing List are not both approved. */
export function isMissingShipDocumentsError(error: unknown): boolean {
  return errorCode(error) === "MISSING_SHIP_DOCUMENTS";
}

export function useRequestPrice(options?: UseRequestPriceOptions) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (shipmentId: number) => shipmentApi.requestPrice(shipmentId),
    onSuccess: (_data, shipmentId) => {
      queryClient.invalidateQueries({ queryKey: ["shipments"] });
      queryClient.invalidateQueries({ queryKey: ["containers"] });

      toast.success(i18n.t("shipment:price.request_submitted"));
      options?.onSuccess?.(shipmentId);
    },
    onError: (error: Error, shipmentId: number) => {
      if (isMissingShipDocumentsError(error)) {
        // Review status may be stale (a document was rejected meanwhile)
        queryClient.invalidateQueries({ queryKey: ["shipment-documents", shipmentId] });
      }
      toast.error(error.message || "Failed to request price", {
        duration: 8000,
      });
      options?.onError?.(error, shipmentId);
    },
  });
}
