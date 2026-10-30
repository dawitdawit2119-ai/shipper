"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shipmentApi } from "@/app/modules/shipment/server/api/shipment.api";
import { quoteApi } from "@/app/modules/shipment/server/api/quote.api";
import { isApiError } from "@/app/modules/shipment/server/api/http";
import { quoteKeys } from "@/app/modules/shipment/server/hooks/use-ship-quote";
import type { ShipQuote } from "@/app/modules/shipment/server/types/quote.types";
import type { ShipmentListResponse } from "@/lib/zod/shipment.schema";
import { toast } from "sonner";
import i18n from "@/i18n";

export function isQuoteChangedError(error: unknown): boolean {
  return isApiError(error) && (error.code === "QUOTE_CHANGED" || error.status === 409);
}

/**
 * Accept the selected ship items.
 * Sends the `document_hash` of the quote the shipper reviewed as `quote_hash` (taken from the
 * ["ship-quote", shipId] cache, fetched if missing). On 409 QUOTE_CHANGED the quote and the
 * offered items are refetched and the shipper is asked to review again.
 */
export function useAcceptShip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      shipId,
      shipItemIds,
      quoteHash,
    }: {
      shipId: number;
      shipItemIds: number[];
      quoteHash?: string | null;
    }) => {
      let hash = quoteHash;
      if (!hash) {
        const cached = queryClient.getQueryData<ShipQuote>(quoteKeys.quote(shipId));
        hash = cached?.document_hash;
      }
      if (!hash) {
        try {
          const quote = await queryClient.fetchQuery({
            queryKey: quoteKeys.quote(shipId),
            queryFn: () => quoteApi.getQuote(shipId),
          });
          hash = quote.document_hash;
        } catch {
          // Quote endpoint unavailable: accept without the hash check (quote_hash is optional)
          hash = null;
        }
      }
      return shipmentApi.acceptShip(shipId, shipItemIds, hash);
    },
    onMutate: async ({ shipId }) => {
      await queryClient.cancelQueries({ queryKey: ["shipments"] });
      await queryClient.cancelQueries({ queryKey: ["shipper-ship-items"] });

      const previousShipmentsQueries = queryClient.getQueriesData<ShipmentListResponse>({
        queryKey: ["shipments"],
      });

      queryClient.setQueriesData<ShipmentListResponse>({ queryKey: ["shipments"] }, (old) => {
        if (!old?.items) return old;
        return {
          ...old,
          items: old.items.map((shipment) =>
            shipment.id === shipId
              ? { ...shipment, status: "accepted_by_shipper" as const }
              : shipment,
          ),
        };
      });

      return { previousShipmentsQueries };
    },
    onError: (error: Error, variables, context) => {
      if (context?.previousShipmentsQueries) {
        context.previousShipmentsQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      if (isQuoteChangedError(error)) {
        queryClient.invalidateQueries({ queryKey: quoteKeys.quote(variables.shipId) });
        queryClient.invalidateQueries({ queryKey: quoteKeys.insurance(variables.shipId) });
        queryClient.invalidateQueries({ queryKey: ["shipper-ship-items"] });
        toast.warning(i18n.t("shipment:quote.changed_title"), {
          description: i18n.t("shipment:quote.changed_error"),
          duration: 10000,
        });
        return;
      }
      toast.error(error.message || "Failed to accept shipment");
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["shipper-ship-items"] });
      queryClient.invalidateQueries({ queryKey: ["shipments"] });
      queryClient.invalidateQueries({ queryKey: ["accepted-ship-items", variables.shipId] });
      queryClient.invalidateQueries({ queryKey: quoteKeys.insurance(variables.shipId) });
      queryClient.removeQueries({ queryKey: quoteKeys.quote(variables.shipId) });
      const message = data.success_message || "Shipment accepted successfully";
      toast.success(message);
    },
  });
}
