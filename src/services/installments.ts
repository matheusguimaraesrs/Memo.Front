import type { Installment, InstallmentPlanInput } from "../types/installment";
import { api } from "./api";

export const installmentsService = {
  getBySaleId(saleId: string) {
    return api.get<Installment[]>(`/installments/sale/${encodeURIComponent(saleId)}`);
  },

  createPlan(saleId: string, data: InstallmentPlanInput) {
    return api.post<Installment[]>(
      `/installments/sale/${encodeURIComponent(saleId)}`,
      data,
    );
  },

  deletePlan(saleId: string) {
    return api.delete(`/installments/sale/${encodeURIComponent(saleId)}`);
  },

  markAsPaid(installmentId: string) {
    return api.patch<Installment>(
      `/installments/${encodeURIComponent(installmentId)}/paid`,
    );
  },

  markAsUnpaid(installmentId: string) {
    return api.patch<Installment>(
      `/installments/${encodeURIComponent(installmentId)}/unpaid`,
    );
  },
};
