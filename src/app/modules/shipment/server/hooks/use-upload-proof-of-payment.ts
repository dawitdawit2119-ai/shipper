import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shipItemDocumentsApi } from "../api/ship-item-documents.api";
import type { ShipItemDocument } from "../types/ship-item-document";

type ProofOfPaymentPayload = {
  shipItemIds: number[];
  file: File;
};

/**
 * Upload one proof of payment document covering one or more ship items.
 * Invalidates the ship-item-documents query for all affected ship items.
 */
export function useUploadProofOfPayment() {
  const qc = useQueryClient();

  return useMutation<ShipItemDocument, Error, ProofOfPaymentPayload>({
    mutationFn: (payload) =>
      shipItemDocumentsApi.uploadProofOfPayment(payload),

    onSuccess: (_data, variables) => {
      // Invalidate documents cache for every ship item that was covered
      variables.shipItemIds.forEach((id) => {
        qc.invalidateQueries({ queryKey: ["ship-item-documents", id] });
      });
      // Also invalidate the accepted ship items list in case status changed
      qc.invalidateQueries({ queryKey: ["accepted-ship-items"] });
    },
  });
}
