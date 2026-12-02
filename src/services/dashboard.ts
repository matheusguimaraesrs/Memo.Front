import type { SaleCashFlowEntry } from "../types/dashboard";
import { api } from "./api";

export const dashboardService = {
  getSalesCashFlow() {
    return api.get<SaleCashFlowEntry[]>("/dashboard/sales-cash-flow");
  },
};
