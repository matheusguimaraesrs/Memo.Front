import type { Customer, CustomerInput, CustomerPagedResponse } from "../types/customer";
import { api } from "./api";

export const customersService = {
  getAll(page = 1, pageSize = 10) {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    return api.get<CustomerPagedResponse>(`/customers?${params}`);
  },

  getById(id: string) {
    return api.get<Customer>(`/customers/${encodeURIComponent(id)}`);
  },

  create(data: CustomerInput) {
    return api.post<string>("/customers", data);
  },

  update(id: string, data: CustomerInput) {
    return api.put<void>(`/customers/${encodeURIComponent(id)}`, data);
  },

  delete(id: string) {
    return api.delete(`/customers/${encodeURIComponent(id)}`);
  },
};
