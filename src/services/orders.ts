import type { OrderInput, OrderPagedResponse, OrderStatus } from "../types/order";
import { api } from "./api";

export const ordersService = {
  getAll(page = 1, pageSize = 10, status?: OrderStatus) {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (status) params.set("status", status);
    return api.get<OrderPagedResponse>(`/orders?${params}`);
  },

  create(data: OrderInput) {
    return api.post<string>("/orders", data);
  },

  update(id: string, data: OrderInput) {
    return api.put<void>(`/orders/${encodeURIComponent(id)}`, data);
  },

  cancel(id: string) {
    return api.post<void>(`/orders/${encodeURIComponent(id)}/cancel`, {});
  },
};
