import type { Product, ProductFilters, ProductInput, ProductPagedResponse } from "../types/product";
import { api } from "./api";

export const productsService = {
  getAll(page = 1, pageSize = 10, filters: ProductFilters = {}) {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    if (filters.search) params.set("search", filters.search);
    if (filters.companyId) params.set("companyId", filters.companyId);
    return api.get<ProductPagedResponse>(`/products?${params}`);
  },

  getById(id: string) {
    return api.get<Product>(`/products/${encodeURIComponent(id)}`);
  },

  create(data: ProductInput) {
    return api.post<string>("/products", data);
  },

  update(id: string, data: ProductInput) {
    return api.put<void>(`/products/${encodeURIComponent(id)}`, data);
  },

  delete(id: string) {
    return api.delete(`/products/${encodeURIComponent(id)}`);
  },
};
