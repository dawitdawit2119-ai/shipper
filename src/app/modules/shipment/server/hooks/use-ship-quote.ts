"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import i18n from "@/i18n";
import { quoteApi } from "../api/quote.api";

export const quoteKeys = {
  quote: (shipId: number | null) => ["ship-quote", shipId] as const,
  insurance: (shipId: number | null) => ["ship-insurance", shipId] as const,
  insuranceProducts: ["insurance-products"] as const,
  insuranceQuote: (shipId: number | null, productId: number | null, value: number | null) =>
    ["insurance-quote", shipId, productId, value] as const,
};

/** The priced quote (totals, insurance, document_hash). Only valid while the ship is `priced`. */
export function useShipQuote(shipId: number | null, enabled = true) {
  return useQuery({
    queryKey: quoteKeys.quote(shipId),
    queryFn: () => quoteApi.getQuote(shipId!),
    enabled: !!shipId && enabled,
    staleTime: 0,
    retry: false,
  });
}

export function useDownloadQuotePdf() {
  return useMutation({
    mutationFn: ({ shipId, trackingNumber }: { shipId: number; trackingNumber?: string }) =>
      quoteApi.downloadQuotePdf(shipId, trackingNumber),
    onError: (error: Error) => {
      toast.error(error.message || i18n.t("shipment:quote.pdf_failed"));
    },
  });
}

export function useInsuranceProducts(enabled = true) {
  return useQuery({
    queryKey: quoteKeys.insuranceProducts,
    queryFn: () => quoteApi.listInsuranceProducts(),
    enabled,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
}

export function useShipInsurance(shipId: number | null, enabled = true) {
  return useQuery({
    queryKey: quoteKeys.insurance(shipId),
    queryFn: () => quoteApi.getShipInsurance(shipId!),
    enabled: !!shipId && enabled,
    retry: false,
  });
}

export function useInsuranceQuote(
  shipId: number | null,
  productId: number | null,
  declaredValue: number | null,
) {
  return useQuery({
    queryKey: quoteKeys.insuranceQuote(shipId, productId, declaredValue),
    queryFn: () => quoteApi.quoteInsurance(shipId!, productId!, declaredValue!),
    enabled: !!shipId && !!productId && !!declaredValue && declaredValue > 0,
    retry: false,
  });
}

function useInvalidateQuote() {
  const qc = useQueryClient();
  return (shipId: number) => {
    qc.invalidateQueries({ queryKey: quoteKeys.insurance(shipId) });
    // Insurance is part of the quote snapshot, so the document_hash changes too
    qc.invalidateQueries({ queryKey: quoteKeys.quote(shipId) });
  };
}

export function useOptInInsurance() {
  const invalidate = useInvalidateQuote();
  return useMutation({
    mutationFn: (v: { shipId: number; productId: number; declaredValue: number }) =>
      quoteApi.optInInsurance(v.shipId, v.productId, v.declaredValue),
    onSuccess: (_data, v) => {
      invalidate(v.shipId);
      toast.success(i18n.t("shipment:insurance.added"));
    },
    onError: (error: Error) => {
      toast.error(error.message || i18n.t("shipment:insurance.failed"));
    },
  });
}

export function useCancelInsurance() {
  const invalidate = useInvalidateQuote();
  return useMutation({
    mutationFn: (shipId: number) => quoteApi.cancelInsurance(shipId),
    onSuccess: (_data, shipId) => {
      invalidate(shipId);
      toast.success(i18n.t("shipment:insurance.removed"));
    },
    onError: (error: Error) => {
      toast.error(error.message || i18n.t("shipment:insurance.failed"));
    },
  });
}
