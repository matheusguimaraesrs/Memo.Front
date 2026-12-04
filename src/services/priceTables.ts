import type { PriceTable, PriceTableImport, PriceTableInput } from "../types/priceTable";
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

  // Sem "apply", o servidor apenas lê o PDF e devolve a prévia.
  importPdf(companyId: string, file: File, apply = false, excludedCodes: string[] = []) {
    const body = new FormData();
    body.append("file", file);
    excludedCodes.forEach((code) => body.append("excludedCodes", code));
    return api.upload<PriceTableImport>(`${path(companyId)}/import${apply ? "?apply=true" : ""}`, body);
  },

  save(companyId: string, data: PriceTableInput) {
    return api.put<void>(path(companyId), { companyId, ...data });
  },
};
