import type { OrderStatus } from "@/src/types/order";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  OPEN: "Pedido",
  BILLED: "Faturado",
  CANCELLED: "Cancelado",
};

export function getOrderDateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Data inválida" : date.toLocaleDateString("pt-BR");
}
