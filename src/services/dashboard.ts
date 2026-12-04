import type {
  CustomerLocation,
  MonthlySales,
  SaleCashFlowEntry,
  SalesGoals,
  SalesGoalsInput,
  SalesPerformance,
  SalesRankings,
  SellerPerformance,
} from "../types/dashboard";
import { api } from "./api";

export const dashboardService = {
  getCustomerLocations() {
    return api.get<CustomerLocation[]>("/dashboard/customer-locations");
  },

  getSalesPerformance() {
    return api.get<SalesPerformance>("/dashboard/sales-performance");
  },

  getSellerPerformance(year?: number, month?: number) {
    const query = new URLSearchParams();
    if (year) query.set("year", String(year));
    if (month) query.set("month", String(month));
    return api.get<SellerPerformance>(`/dashboard/seller-performance?${query}`);
  },

  getMonthlySales() {
    return api.get<MonthlySales>("/dashboard/monthly-sales");
  },

  getSalesGoals() {
    return api.get<SalesGoals>("/dashboard/sales-goals");
  },

  saveSalesGoals(data: SalesGoalsInput) {
    return api.put<void>("/dashboard/sales-goals", data);
  },

  getSalesRankings() {
    return api.get<SalesRankings>("/dashboard/sales-rankings");
  },

  getSalesCashFlow() {
    return api.get<SaleCashFlowEntry[]>("/dashboard/sales-cash-flow");
  },
};
