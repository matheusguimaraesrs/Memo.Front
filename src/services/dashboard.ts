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

  getSellerPerformance() {
    return api.get<SellerPerformance>("/dashboard/seller-performance");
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
