import type { DateRange } from "../types/dateRange";
import type { OrderInput, OrderPagedResponse, OrderStatus } from "../types/order";
import { api } from "./api";

export const ordersService = {
  getAll(page = 1, pageSize = 10, status?: OrderStatus, range?: DateRange) {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (status) params.set("status", status);
    if (range?.from) params.set("from", range.from);
    if (range?.to) params.set("to", range.to);
    return api.get<OrderPagedResponse>(`/orders?${params}`);
  },

  getYears() {
    return api.get<number[]>("/orders/years");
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
