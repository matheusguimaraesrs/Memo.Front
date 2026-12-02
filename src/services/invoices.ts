import type { Invoice } from "../types/sale";
import { api } from "./api";

export interface RegisterInvoiceInput {
  invoiceNumber: string;
  billingDate: string;
}

export const invoicesService = {
  getBySaleId(saleId: string) {
    return api.get<Invoice>(`/invoices/sale/${encodeURIComponent(saleId)}`);
  },

  register(saleId: string, data: RegisterInvoiceInput) {
    return api.post<Invoice>(
      `/invoices/sale/${encodeURIComponent(saleId)}`,
      data,
    );
  },
};
