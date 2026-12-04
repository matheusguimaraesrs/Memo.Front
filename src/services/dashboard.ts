import type { SaleCashFlowEntry, SalesPerformance, SalesRankings } from "../types/dashboard";
import { api } from "./api";

export const dashboardService = {
  getSalesPerformance() {
    return api.get<SalesPerformance>("/dashboard/sales-performance");
  },

  getSalesRankings() {
    return api.get<SalesRankings>("/dashboard/sales-rankings");
  },

  getSalesCashFlow() {
    return api.get<SaleCashFlowEntry[]>("/dashboard/sales-cash-flow");
  },
};
