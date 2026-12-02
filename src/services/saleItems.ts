import type { SaleItem } from "../types/saleItem";
import { api } from "./api";

export const saleItemsService = {
  getBySaleId(saleId: string) {
    return api.get<SaleItem[]>(`/sale-items/sale/${encodeURIComponent(saleId)}`);
  },
};
