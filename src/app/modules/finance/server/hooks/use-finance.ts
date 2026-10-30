"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { financeApi } from "../api/finance.api";
import type { InvoiceListParams } from "../types/finance.types";

export const financeKeys = {
  all: ["finance"] as const,
  invoices: (params: InvoiceListParams) =>
    ["finance", "invoices", params] as const,
  invoice: (id: number) => ["finance", "invoice", id] as const,
  creditTerms: ["finance", "credit-terms"] as const,
};

export function useInvoices(params: InvoiceListParams) {
  return useQuery({
    queryKey: financeKeys.invoices(params),
    queryFn: () => financeApi.listInvoices(params),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(id: number | null) {
  return useQuery({
    queryKey: financeKeys.invoice(id ?? 0),
    queryFn: () => financeApi.getInvoice(id as number),
    enabled: typeof id === "number" && id > 0,
  });
}

export function useCreditTerms() {
  return useQuery({
    queryKey: financeKeys.creditTerms,
    queryFn: () => financeApi.getCreditTerms(),
  });
}

export function useDownloadInvoicePdf() {
  return useMutation({
    mutationFn: ({
      id,
      invoiceNumber,
    }: {
      id: number;
      invoiceNumber?: string | null;
    }) => financeApi.downloadInvoicePdf(id, invoiceNumber),
  });
}
