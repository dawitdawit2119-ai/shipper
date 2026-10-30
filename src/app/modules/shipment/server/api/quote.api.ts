import { apiJson, apiJsonBody, buildQuery, downloadFile } from "./http";
import type {
  InsuranceProduct,
  InsuranceQuote,
  ShipInsurance,
  ShipQuote,
} from "../types/quote.types";
import type { CudResponse } from "../types/tracking.types";

const BASE = "/finance/shipper";

export const quoteApi = {
  /** GET /finance/shipper/ships/{id}/quote — JSON quote with document_hash */
  getQuote(shipId: number): Promise<ShipQuote> {
    return apiJson<ShipQuote>(`${BASE}/ships/${shipId}/quote`);
  },

  /** GET /finance/shipper/ships/{id}/quote/pdf */
  downloadQuotePdf(shipId: number, trackingNumber?: string): Promise<void> {
    return downloadFile(
      `${BASE}/ships/${shipId}/quote/pdf`,
      `quote_${trackingNumber ?? shipId}.pdf`,
    );
  },

  listInsuranceProducts(): Promise<InsuranceProduct[]> {
    return apiJson<InsuranceProduct[]>(`${BASE}/insurance-products`);
  },

  quoteInsurance(shipId: number, productId: number, declaredValue: number): Promise<InsuranceQuote> {
    return apiJson<InsuranceQuote>(
      `${BASE}/ships/${shipId}/insurance/quote${buildQuery({
        product_id: productId,
        declared_value: declaredValue,
      })}`,
    );
  },

  /** Returns null when the shipper has not chosen insurance */
  async getShipInsurance(shipId: number): Promise<ShipInsurance | null> {
    const res = await apiJson<ShipInsurance | null>(`${BASE}/ships/${shipId}/insurance`);
    return res ?? null;
  },

  optInInsurance(shipId: number, productId: number, declaredValue: number) {
    return apiJsonBody<CudResponse<ShipInsurance>>(`${BASE}/ships/${shipId}/insurance`, "POST", {
      product_id: productId,
      declared_value: declaredValue,
    });
  },

  cancelInsurance(shipId: number) {
    return apiJsonBody<CudResponse<ShipInsurance>>(`${BASE}/ships/${shipId}/insurance`, "DELETE");
  },
};
