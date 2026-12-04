export interface PriceSchedule {
  tierStartsKg: number[];
  tierPrices: number[];
  fullLoadPrice: number;
  /** Peso a partir do qual só vale carga fechada; null se a última faixa não tem teto. */
  fullLoadFromKg: number | null;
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
  fullLoadFromKg: number | null;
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
  fullLoadFromKg: number | null;
  products: ImportedProduct[];
  removedFromTable: string[];
  warnings: string[];
  applied: boolean;
}
