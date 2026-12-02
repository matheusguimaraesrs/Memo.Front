export interface SaleItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface SaleItemInput {
  productId: string;
  quantity: number;
}
