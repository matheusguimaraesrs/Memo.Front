"use client";

import { useState } from "react";
import Modal from "@/src/components/ui/Modal";
import { ordersService } from "@/src/services/orders";
import { salesService } from "@/src/services/sales";
import type { Order, OrderInput } from "@/src/types/order";
import type { SaleInput } from "@/src/types/sale";
import SaleForm, { type SaleFormValues } from "../sales/SaleForm";
import OrderDetails from "./OrderDetails";
import type { OrderReferences } from "./useOrderReferences";

export type OrderAction =
  | { type: "create" }
  | { type: "view" | "edit" | "bill" | "cancel"; order: Order };

interface OrderDialogsProps {
  action: OrderAction | null;
  references: OrderReferences;
  /** O faturamento só é oferecido no Kanban. */
  canBill?: boolean;
  onAction: (action: OrderAction) => void;
  onClose: () => void;
  onDone: (message: string) => void;
}

function toFormValues(order: Order, keepDate: boolean): SaleFormValues {
  return {
    ...order,
    // No faturamento a data é a de hoje, não a do pedido.
    date: keepDate ? order.orderDate : undefined,
  };
}

function toOrderInput(data: SaleInput): OrderInput {
  return {
    customerId: data.customerId,
    companyId: data.companyId,
    sellerId: data.sellerId,
    orderDate: data.saleDate,
    typeSale: data.typeSale,
    items: data.items,
    isFullLoad: data.isFullLoad,
    installmentCount: data.installmentCount,
    firstInstallmentDueDate: data.firstInstallmentDueDate,
    installmentIntervalDays: data.installmentIntervalDays,
    cashDueDate: data.cashDueDate,
  };
}

export default function OrderDialogs({ action, references, canBill = false, onAction, onClose, onDone }: OrderDialogsProps) {
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const order = action && action.type !== "create" ? action.order : null;
  const customerName = references.customers.find((customer) => customer.id === order?.customerId)?.name;

  function close() {
    if (cancelling) return;
    setCancelError(null);
    onClose();
  }

  async function handleSubmit(data: SaleInput) {
    if (action?.type === "create") {
      await ordersService.create(toOrderInput(data));
      onDone("Pedido criado.");
    } else if (action?.type === "edit") {
      await ordersService.update(action.order.id, toOrderInput(data));
      onDone("Pedido alterado.");
    } else if (action?.type === "bill") {
      await salesService.create({ ...data, orderId: action.order.id });
      onDone("Pedido faturado. A venda já está disponível em Vendas.");
    }
  }

  async function handleCancelOrder() {
    if (!order) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await ordersService.cancel(order.id);
      onDone("Pedido cancelado.");
    } catch (requestError: unknown) {
      setCancelError(requestError instanceof Error ? requestError.message : "Não foi possível cancelar o pedido.");
    } finally {
      setCancelling(false);
    }
  }

  const formOpen = action?.type === "create" || action?.type === "edit" || action?.type === "bill";
  const title = action?.type === "edit" ? "Alterar pedido" : action?.type === "bill" ? "Faturar pedido" : "Novo pedido";

  return (
    <>
      <Modal open={action?.type === "view"} title="Detalhes do pedido" onClose={close}>
        {action?.type === "view" && (
          <OrderDetails
            order={action.order}
            references={references}
            onBill={canBill ? () => onAction({ type: "bill", order: action.order }) : undefined}
            onEdit={() => onAction({ type: "edit", order: action.order })}
            onCancelOrder={() => onAction({ type: "cancel", order: action.order })}
          />
        )}
      </Modal>

      <Modal open={formOpen} title={title} onClose={close}>
        {formOpen && (
          <SaleForm
            key={`${action.type}-${order?.id ?? "novo"}`}
            mode={action.type === "bill" ? "billing" : "order"}
            initial={order ? toFormValues(order, action.type === "edit") : undefined}
            customers={references.customers}
            companies={references.companies}
            sellers={references.sellers}
            products={references.products}
            referencesLoading={references.loading}
            referencesError={references.error}
            onSubmit={handleSubmit}
            onCancel={close}
          />
        )}
      </Modal>

      <Modal open={action?.type === "cancel"} title="Cancelar pedido" onClose={close}>
        {action?.type === "cancel" && (
          <div className="space-y-5">
            <p>Deseja realmente cancelar o pedido de <strong>{customerName ?? "cliente indisponível"}</strong>?</p>
            {cancelError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{cancelError}</p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={close}
                disabled={cancelling}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => void handleCancelOrder()}
                disabled={cancelling}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? "Cancelando..." : "Cancelar pedido"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
