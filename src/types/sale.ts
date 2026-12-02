import type { PagedResponse } from "./pagination";
import type { SaleItemInput } from "./saleItem";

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
  items: SaleItemInput[];
}

export type SalePagedResponse = PagedResponse<Sale>;
