import type { PagedResponse } from "./pagination";

export interface Product {
  id: string;
  name: string;
  description: string | null;
  unitPrice: number;
  companyId: string;
}

export interface ProductInput {
  name: string;
  description: string | null;
  unitPrice: number;
  companyId: string | null;
}

export interface ProductFilters {
  search?: string;
  companyId?: string;
}

export type ProductPagedResponse = PagedResponse<Product>;
