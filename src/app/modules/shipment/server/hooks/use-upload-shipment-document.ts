import { useMutation, useQueryClient } from "@tanstack/react-query";
import { shipmentDocumentsApi } from "../api/shipment-documents.api";
import type { DeclaredFields } from "@/components/verification/types";

type UploadShipmentDocumentPayload = {
  document_type: string;
  file: File;
  declared_fields?: DeclaredFields;
};

export function useUploadShipmentDocument(shipId: number) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadShipmentDocumentPayload) =>
      shipmentDocumentsApi.upload(shipId, payload),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["shipment-documents"],
      });
    },
  });
}
