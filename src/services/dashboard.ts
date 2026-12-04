import type { SaleCashFlowEntry, SalesRankings } from "../types/dashboard";
import { api } from "./api";

export const dashboardService = {
  getSalesRankings() {
    return api.get<SalesRankings>("/dashboard/sales-rankings");
  },

  getSalesCashFlow() {
    return api.get<SaleCashFlowEntry[]>("/dashboard/sales-cash-flow");
  },
};
