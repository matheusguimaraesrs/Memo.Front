import type { PagedResponse } from "./pagination";

export interface Product {
  id: string;
  code: string;
  line: string;
  name: string;
  description: string | null;
  weightKg: number;
  companyId: string;
}

export interface ProductInput {
  code: string;
  line: string;
  name: string;
  description: string | null;
  weightKg: number;
  companyId: string | null;
}

export interface ProductFilters {
  search?: string;
  companyId?: string;
  line?: string;
}

export type ProductPagedResponse = PagedResponse<Product>;
