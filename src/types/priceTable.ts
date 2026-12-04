export interface PriceSchedule {
  tierStartsKg: number[];
  tierPrices: number[];
  fullLoadPrice: number;
}

export interface PriceTableItem {
  productId: string;
  tierPrices: number[];
  fullLoadPrice: number;
}

export interface PriceTableInput {
  name: string;
  referenceMonth: string;
  tierStartsKg: number[];
  items: PriceTableItem[];
}

export interface PriceTable extends PriceTableInput {
  id: string;
  companyId: string;
}
