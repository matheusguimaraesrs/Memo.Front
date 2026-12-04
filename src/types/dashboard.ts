export interface SaleCashFlowEntry {
  saleId: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  isPaid: boolean;
  paidAt: string | null;
}

export interface RevenueShare {
  id: string;
  name: string | null;
  amount: number;
  share: number;
}

export interface ProductRanking {
  id: string;
  name: string | null;
  units: number;
  amount: number;
}

export interface SalesRankings {
  year: number;
  companies: RevenueShare[];
  customers: RevenueShare[];
  products: ProductRanking[];
}
