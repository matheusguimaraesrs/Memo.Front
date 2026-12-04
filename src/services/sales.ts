import type { Sale, SaleInput, SalePagedResponse } from "../types/sale";
import { api } from "./api";

export const salesService = {
  getAll(page = 1, pageSize = 10) {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    return api.get<SalePagedResponse>(`/sales?${params}`);
  },

  getById(id: string) {
    return api.get<Sale>(`/sales/${encodeURIComponent(id)}`);
  },

  create(data: SaleInput) {
    return api.post<string>("/sales", data);
  },

  update(id: string, data: SaleInput) {
    return api.put<void>(`/sales/${encodeURIComponent(id)}`, data);
  },

  cancel(id: string) {
    return api.post<void>(`/sales/${encodeURIComponent(id)}/cancel`, {});
  },

  delete(id: string) {
    return api.delete(`/sales/${encodeURIComponent(id)}`);
  },
};
