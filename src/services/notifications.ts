import type { OverdueSale } from "../types/notification";
import { api } from "./api";

export const notificationsService = {
  getOverdueSales() {
    return api.get<OverdueSale[]>("/notifications/overdue-sales");
  },
};
