export interface Installment {
  id: string;
  saleId: string;
  installmentNumber: number;
  dueDate: string;
  installmentValue: number;
  paidAt: string | null;
  isPaid: boolean;
}

export interface InstallmentPlanInput {
  installmentCount: number;
  firstInstallmentDueDate: string | null;
  installmentIntervalDays: number;
}
