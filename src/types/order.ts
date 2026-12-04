import type { PagedResponse } from "./pagination";
import type { SaleType } from "./sale";
import type { SaleItemInput } from "./saleItem";

export type OrderStatus = "OPEN" | "BILLED" | "CANCELLED";

export interface OrderItem {
  productId: string;
  quantity: number;
  productCode: string;
  productName: string;
  unitWeightKg: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  companyId: string;
  sellerId: string;
  orderDate: string;
  typeSale: SaleType;
  isFullLoad: boolean;
  status: OrderStatus;
  saleId: string | null;
  amount: number;
  totalWeightKg: number;
  installmentCount: number;
  firstInstallmentDueDate: string | null;
  installmentIntervalDays: number;
  cashDueDate: string | null;
  items: OrderItem[];
  /** Motivo pelo qual o valor não pôde ser calculado pela tabela atual. */
  priceWarning: string | null;
}

export interface OrderInput {
  customerId: string;
  companyId: string;
  sellerId: string;
  orderDate: string;
  typeSale: SaleType;
  items: SaleItemInput[];
  isFullLoad: boolean;
  installmentCount?: number;
  firstInstallmentDueDate?: string;
  installmentIntervalDays?: number;
  cashDueDate?: string;
}

export type OrderPagedResponse = PagedResponse<Order>;
