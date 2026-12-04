export interface OverdueSale {
  saleId: string;
  customerName: string | null;
  invoiceNumber: string;
  overdueAmount: number;
  overdueInstallments: number;
  oldestDueDate: string;
  daysOverdue: number;
}
