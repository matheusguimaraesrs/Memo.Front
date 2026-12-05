import Link from "next/link";
import type { Order } from "@/src/types/order";
import { formatCurrency, formatWeight } from "@/src/utils/pricing";
import { getOrderDateLabel, ORDER_STATUS_LABELS } from "./orderLabels";
import type { OrderReferences } from "./useOrderReferences";

interface OrderDetailsProps {
  order: Order;
  references: OrderReferences;
  onBill?: () => void;
  onEdit: () => void;
  onCancelOrder: () => void;
}

function getDueDateLabel(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function getPaymentLabel(order: Order) {
  if (order.installmentCount > 1) {
    const firstDueDate = order.firstInstallmentDueDate
      ? getDueDateLabel(order.firstInstallmentDueDate)
      : "data não definida";
    return `${order.installmentCount} parcelas; primeiro vencimento em ${firstDueDate} e intervalo de ${order.installmentIntervalDays} dias.`;
  }
  return order.cashDueDate
    ? `Pagamento à vista; vencimento em ${getDueDateLabel(order.cashDueDate)}.`
    : "Pagamento à vista; o vencimento é definido no faturamento.";
}

export default function OrderDetails({ order, references, onBill, onEdit, onCancelOrder }: OrderDetailsProps) {
  const company = references.companies.find((item) => item.id === order.companyId);
  const isOpen = order.status === "OPEN";
  const isFreeSample = order.typeSale === "FREE_SAMPLE";
  const commission = company && !isFreeSample
    ? Math.round((order.amount * company.commissionPercentage / 100 + Number.EPSILON) * 100) / 100
    : 0;
  const details = [
    ["Data do pedido", getOrderDateLabel(order.orderDate)],
    ["Situação", ORDER_STATUS_LABELS[order.status]],
    ["Cliente", references.customers.find((item) => item.id === order.customerId)?.name ?? "Cliente não disponível"],
    ["Empresa", company?.name ?? "Empresa não disponível"],
    ["Vendedor", references.sellers.find((item) => item.id === order.sellerId)?.name ?? "Vendedor não disponível"],
    ["Tipo", isFreeSample ? "Amostra grátis" : "Venda"],
    ["Peso total", `${formatWeight(order.totalWeightKg)}${order.isFullLoad ? " · Carga fechada" : ""}`],
  ];

  return (
    <div className="space-y-5">
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {details.map(([term, value]) => (
          <div key={term}>
            <dt className="text-muted">{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {!isFreeSample && (
        <section className="space-y-2 border-t border-border pt-4">
          <h3 className="font-semibold">Pagamento</h3>
          <p className="text-sm text-muted">{getPaymentLabel(order)}</p>
        </section>
      )}

      <div className="max-h-64 space-y-2 overflow-y-auto border-t border-border pr-2 pt-4">
        <h3 className="font-semibold">Itens do pedido</h3>
        {order.items.map((item) => (
          <div
            key={item.productId}
            className="flex items-start justify-between gap-4 rounded-xl border border-border p-3 text-sm"
          >
            <div className="min-w-0">
              <p className="font-medium">{item.productCode} · {item.productName}</p>
              <p className="text-xs text-muted">
                {item.quantity} × {formatCurrency(item.unitPrice)} · {formatWeight(item.quantity * item.unitWeightKg)}
              </p>
            </div>
            <strong className="whitespace-nowrap">
              {formatCurrency(isFreeSample ? 0 : item.quantity * item.unitPrice)}
            </strong>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-border pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <span>Total do pedido</span>
          <strong>{formatCurrency(order.amount)}</strong>
        </div>
        {isOpen && (
          <>
            <div className="flex justify-between gap-4 text-muted">
              <span>Comissão estimada</span>
              <span>{formatCurrency(commission)}</span>
            </div>
            <p className="text-xs text-muted">
              Valores estimados pela tabela atual; os preços definitivos são os do faturamento.
            </p>
          </>
        )}
        {order.priceWarning && <p role="alert" className="text-sm text-red-600">{order.priceWarning}</p>}
      </div>

      {(isOpen || order.saleId) && (
        <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-4">
          {isOpen && (
            <>
              <button
                type="button"
                onClick={onCancelOrder}
                className="mr-auto rounded-xl px-4 py-2 text-sm text-red-600 hover:bg-surface-muted"
              >
                Cancelar pedido
              </button>
              <button
                type="button"
                onClick={onEdit}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted"
              >
                Editar
              </button>
              {onBill && (
                <button
                  type="button"
                  onClick={onBill}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  Faturar
                </button>
              )}
            </>
          )}
          {order.saleId && (
            <Link href={`/sales?venda=${order.saleId}`} className="text-sm text-primary underline">Ver venda</Link>
          )}
        </div>
      )}
    </div>
  );
}
