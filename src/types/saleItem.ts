import type { PriceSchedule } from "./priceTable";

// Dados do produto e preços gravados no momento da venda.
export interface SaleItem extends PriceSchedule {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  productCode: string;
  productLine: string;
  productName: string;
  unitWeightKg: number;
}

export interface SaleItemInput {
  productId: string;
  quantity: number;
}
