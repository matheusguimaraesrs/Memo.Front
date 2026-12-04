import type { PagedResponse } from "./pagination";
import type { SaleItemInput } from "./saleItem";

export type SaleType = "SALE" | "FREE_SAMPLE";

export interface Invoice {
  id: string;
  saleId: string;
  invoiceNumber: string;
  billingDate: string;
}

export interface Sale {
  id: string;
  customerId: string;
  companyId: string;
  sellerId: string;
  saleDate: string;
  typeSale: SaleType;
  amount: number;
  commission: number;
  installmentCount: number;
  firstInstallmentDueDate: string | null;
  installmentIntervalDays: number;
  cashDueDate: string | null;
  invoice: Invoice | null;
  isOverdue: boolean;
  isPartiallyPaid: boolean;
  isPaid: boolean;
  isFullLoad: boolean;
  totalWeightKg: number;
  isCancelled: boolean;
}

export interface SaleInput {
  customerId: string;
  companyId: string;
  sellerId: string;
  saleDate: string;
  typeSale: SaleType;
  items: SaleItemInput[];
  isFullLoad: boolean;
  isInstallmentPayment?: boolean;
  installmentCount?: number;
  firstInstallmentDueDate?: string;
  installmentIntervalDays?: number;
  cashDueDate?: string;
  invoiceNumber?: string;
  billingDate?: string;
  /** Pedido que está sendo faturado. */
  orderId?: string;
}

export type SalePagedResponse = PagedResponse<Sale>;
