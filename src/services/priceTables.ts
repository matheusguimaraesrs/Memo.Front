import type { PriceTable, PriceTableInput } from "../types/priceTable";
import { api, ApiError } from "./api";

function path(companyId: string) {
  return `/companies/${encodeURIComponent(companyId)}/price-table`;
}

export const priceTablesService = {
  // Empresa sem tabela cadastrada devolve null.
  async getByCompany(companyId: string): Promise<PriceTable | null> {
    try {
      return await api.get<PriceTable>(path(companyId));
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  save(companyId: string, data: PriceTableInput) {
    return api.put<void>(path(companyId), { companyId, ...data });
  },
};
