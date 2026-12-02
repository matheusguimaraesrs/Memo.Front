import type { PagedResponse } from "./pagination";

export type SaleType = "SALE" | "FREE_SAMPLE";

export interface Sale {
  id: string;
  customerId: string;
  companyId: string;
  sellerId: string;
  saleDate: string;
  typeSale: SaleType;
  amount: number;
  commission: number;
}

export interface SaleInput {
  customerId: string;
  companyId: string;
  sellerId: string;
  saleDate: string;
  typeSale: SaleType;
  amount: number;
}

export type SalePagedResponse = PagedResponse<Sale>;
