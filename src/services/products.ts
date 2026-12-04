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
    if (filters.line) params.set("line", filters.line);
    return api.get<ProductPagedResponse>(`/products?${params}`);
  },

  getLines(companyId?: string) {
    const params = new URLSearchParams(companyId ? { companyId } : {});
    return api.get<string[]>(`/products/lines?${params}`);
  },

  async getAllByCompany(companyId: string) {
    const firstPage = await this.getAll(1, 100, { companyId });
    const remainingPages = await Promise.all(
      Array.from({ length: Math.max(firstPage.totalPages - 1, 0) }, (_, index) =>
        this.getAll(index + 2, 100, { companyId }),
      ),
    );
    return [...firstPage.items, ...remainingPages.flatMap((page) => page.items)];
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
