import type { Company, CompanyInput, CompanyPagedResponse } from "../types/company";
import { api } from "./api";

export const companiesService = {
  getAll(page = 1, pageSize = 10) {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    return api.get<CompanyPagedResponse>(`/companies?${params}`);
  },

  async getAllItems(pageSize = 100) {
    const firstPage = await this.getAll(1, pageSize);
    if (firstPage.totalPages <= 1) return firstPage.items;

    const remainingPages = await Promise.all(
      Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
        this.getAll(index + 2, pageSize),
      ),
    );
    return [...firstPage.items, ...remainingPages.flatMap((page) => page.items)];
  },

  getById(id: string) {
    return api.get<Company>(`/companies/${encodeURIComponent(id)}`);
  },

  create(data: CompanyInput) {
    return api.post<string>("/companies", data);
  },

  update(id: string, data: CompanyInput) {
    return api.put<void>(`/companies/${encodeURIComponent(id)}`, data);
  },

  delete(id: string) {
    return api.delete(`/companies/${encodeURIComponent(id)}`);
  },
};
