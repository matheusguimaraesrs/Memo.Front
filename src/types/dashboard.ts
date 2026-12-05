export interface SaleCashFlowEntry {
  saleId: string;
  installmentNumber: number;
  dueDate: string;
  amount: number;
  /** Parte da comissão da venda que cabe a esta parcela. */
  commission: number;
  isPaid: boolean;
  paidAt: string | null;
}

export interface SalesPerformance {
  year: number;
  revenue: number;
  previousRevenue: number;
  orders: number;
  previousOrders: number;
  monthlyOrderAverage: number;
  cancelledOrders: number;
  previousCancelledOrders: number;
  monthlyCancelledAverage: number;
}

export interface SellerMonthEntry {
  month: number;
  sales: number;
  salesAmount: number;
  /** Comissão recebida no mês. */
  profit: number;
  orders: number;
  cancelledOrders: number;
}

export interface SellerPerformanceEntry {
  id: string;
  name: string | null;
  /** Os doze meses do ano corrente. */
  months: SellerMonthEntry[];
}

export interface SellerPerformance {
  year: number;
  /** Mês vigente. */
  month: number;
  sellers: SellerPerformanceEntry[];
}

export interface SalesTotal {
  count: number;
  amount: number;
}

export interface MonthlySalesEntry {
  month: number;
  orders: SalesTotal;
  billed: SalesTotal;
  paid: SalesTotal;
  cancelled: SalesTotal;
}

export interface MonthlySales {
  year: number;
  months: MonthlySalesEntry[];
}

export interface SalesGoals {
  year: number;
  month: number;
  day: number;
  daysInMonth: number;
  monthGoal: number | null;
  monthAchieved: number;
  /** Doze vezes a meta mensal. */
  yearGoal: number | null;
  yearAchieved: number;
}

export interface SalesGoalsInput {
  year: number;
  monthlyAmount: number | null;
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

export type CustomerLocation = {
  state: string;
  city: string;
  neighborhood: string;
  customers: number;
};
