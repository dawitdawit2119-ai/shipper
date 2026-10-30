import { apiGet, buildQuery } from "@/app/modules/operations/lib/api";
import { downloadFile } from "@/app/modules/operations/lib/download-file";
import type {
  CreditTerms,
  InvoiceDetail,
  InvoiceListParams,
  InvoiceListResponse,
} from "../types/finance.types";

const BASE = "/finance/shipper";

export const financeApi = {
  listInvoices(params: InvoiceListParams = {}) {
    return apiGet<InvoiceListResponse>(
      `${BASE}/invoices${buildQuery({
        page: params.page,
        per_page: params.per_page,
        status: params.status,
      })}`,
    );
  },

  getInvoice(id: number) {
    return apiGet<InvoiceDetail>(`${BASE}/invoices/${id}`);
  },

  getCreditTerms() {
    return apiGet<CreditTerms>(`${BASE}/credit-terms`);
  },

  downloadInvoicePdf(id: number, invoiceNumber?: string | null) {
    return downloadFile({
      url: `${BASE}/invoices/${id}/pdf`,
      fallbackFileName: `invoice_${invoiceNumber || id}.pdf`,
      mimeType: "application/pdf",
    });
  },
};
