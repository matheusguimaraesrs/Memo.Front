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

export type ImportStatus = "NEW" | "UPDATED" | "RESTORED" | "UNCHANGED";

export interface ImportedProduct {
  code: string;
  line: string;
  name: string;
  weightKg: number;
  tierPrices: number[];
  fullLoadPrice: number;
  status: ImportStatus;
}

export interface PriceTableImport {
  name: string;
  referenceMonth: string;
  tierStartsKg: number[];
  products: ImportedProduct[];
  removedFromTable: string[];
  warnings: string[];
  applied: boolean;
}
