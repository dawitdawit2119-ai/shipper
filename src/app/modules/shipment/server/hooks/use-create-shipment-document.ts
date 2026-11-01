import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shipmentDocumentsApi } from "../api/shipment-documents.api";
import type { DeclaredFields } from "@/components/verification/types";

export function useCreateShipmentDocument(shipId: number) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: { document_type: string; file: File; declared_fields?: DeclaredFields }) =>
      shipmentDocumentsApi.upload(shipId, payload),

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shipment-documents"] });
    },
  });
}
