"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import MonthFilter from "@/src/components/ui/MonthFilter";
import { useMonthFilter } from "@/src/hooks/useMonthFilter";
import { ordersService } from "@/src/services/orders";
import type { Order, OrderPagedResponse } from "@/src/types/order";
import { formatCurrency, formatWeight } from "@/src/utils/pricing";
import OrderDialogs, { type OrderAction } from "../OrderDialogs";
import { getOrderDateLabel, ORDER_STATUS_LABELS } from "../orderLabels";
import { openOnActivate } from "../openOnActivate";
import { useOrderReferences } from "../useOrderReferences";

const COLUMN_SIZE = 100;
// Novas etapas entram aqui, na ordem do fluxo.
const STAGES = ["OPEN", "BILLED"] as const;

type Board = Record<(typeof STAGES)[number], OrderPagedResponse>;

export default function OrdersKanbanPage() {
  const references = useOrderReferences();
  const period = useMonthFilter();
  const { range } = period;
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [action, setAction] = useState<OrderAction | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  useEffect(() => {
    if (!range) return;
    const selected = range;
    let cancelled = false;

    async function load() {
      try {
        const [open, billed] = await Promise.all(
          STAGES.map((stage) => ordersService.getAll(1, COLUMN_SIZE, stage, selected)),
        );
        if (!cancelled) {
          setBoard({ OPEN: open, BILLED: billed });
          setError(null);
        }
      } catch (loadError: unknown) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar pedidos.");
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [range, refreshKey]);

  function open(next: OrderAction) {
    setMessage(null);
    setAction(next);
  }

  // Soltar um pedido na coluna Faturado abre o faturamento; o card só muda depois de confirmado.
  function handleDrop() {
    const order = board?.OPEN.items.find((item) => item.id === draggedId);
    setDraggedId(null);
    if (order) open({ type: "bill", order });
  }

  const customerNames = new Map(references.customers.map((customer) => [customer.id, customer.name]));
  const companyNames = new Map(references.companies.map((company) => [company.id, company.name]));

  function renderCard(order: Order) {
    const isOpen = order.status === "OPEN";
    return (
      <li
        key={order.id}
        aria-label={`Abrir detalhes do pedido de ${customerNames.get(order.customerId) ?? "cliente"}`}
        {...openOnActivate(() => open({ type: "view", order }))}
        draggable={isOpen}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", order.id);
          event.dataTransfer.effectAllowed = "move";
          setDraggedId(order.id);
        }}
        onDragEnd={() => setDraggedId(null)}
        className={`space-y-2 rounded-xl border border-border bg-surface p-3 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-primary ${
          isOpen ? "cursor-pointer active:cursor-grabbing" : "cursor-pointer"
        } ${draggedId === order.id ? "opacity-50" : ""}`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium">{customerNames.get(order.customerId) ?? "Cliente indisponível"}</p>
          <p className="whitespace-nowrap font-semibold">{formatCurrency(order.amount)}</p>
        </div>
        <p className="text-xs text-muted">
          {companyNames.get(order.companyId) ?? "Empresa indisponível"} · {getOrderDateLabel(order.orderDate)}
        </p>
        <p className="text-xs text-muted">
          {order.items.length} {order.items.length === 1 ? "produto" : "produtos"} · {formatWeight(order.totalWeightKg)}
          {order.typeSale === "FREE_SAMPLE" && " · Amostra grátis"}
        </p>
        {order.priceWarning && <p className="text-xs text-red-500">{order.priceWarning}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {isOpen && (
            <>
              <button
                type="button"
                onClick={() => open({ type: "cancel", order })}
                className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-surface-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => open({ type: "edit", order })}
                className="rounded-lg px-2 py-1 text-xs hover:bg-surface-muted"
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => open({ type: "bill", order })}
                className="rounded-lg bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
              >
                Faturar
              </button>
            </>
          )}
          {order.saleId && (
            <Link href={`/sales?venda=${order.saleId}`} className="text-xs text-primary underline">Ver venda</Link>
          )}
        </div>
      </li>
    );
  }

  return (
    <section aria-label="Kanban de pedidos" className="mx-auto w-full max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <CreateButton onClick={() => open({ type: "create" })}>Novo pedido</CreateButton>
        <MonthFilter selected={period.selected} onChange={period.select} loadYears={ordersService.getYears} refreshKey={refreshKey} />
      </div>
      {message && <p role="status" className="text-sm text-muted">{message}</p>}
      {references.error && <p role="alert" className="text-red-600">Erro ao carregar cadastros: {references.error}</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar pedidos: {error}</p>}
      {!board && !error && <p role="status">Carregando pedidos...</p>}

      {board && (
        <div className="grid gap-4 md:grid-cols-2">
          {STAGES.map((stage) => {
            const column = board[stage];
            const accepts = stage === "BILLED" && draggedId !== null;
            return (
              <div
                key={stage}
                onDragOver={(event) => { if (accepts) event.preventDefault(); }}
                onDrop={(event) => {
                  if (!accepts) return;
                  event.preventDefault();
                  handleDrop();
                }}
                className={`flex min-h-80 flex-col gap-3 rounded-2xl border bg-surface-muted p-3 ${
                  accepts ? "border-dashed border-primary" : "border-border"
                }`}
              >
                <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                  {ORDER_STATUS_LABELS[stage]}
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">{column.totalItems}</span>
                </h2>
                {column.items.length === 0 && (
                  <p className="px-1 text-sm text-muted">
                    {stage === "OPEN" ? "Nenhum pedido em aberto neste mês." : "Arraste um pedido para cá para faturar."}
                  </p>
                )}
                {/* A coluna rola sozinha, para a página não crescer com a quantidade de pedidos. */}
                <ul className="max-h-[max(20rem,calc(100dvh-19rem))] space-y-3 overflow-y-auto p-0.5 pr-2 [scrollbar-color:var(--muted)_transparent] [scrollbar-width:thin]">
                  {column.items.map(renderCard)}
                </ul>
                {column.totalItems > column.items.length && (
                  <p className="px-1 text-xs text-muted">Mostrando os {column.items.length} mais recentes.</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <OrderDialogs
        action={action}
        references={references}
        canBill
        onAction={open}
        onClose={() => setAction(null)}
        onDone={(done) => {
          setAction(null);
          setMessage(done);
          setRefreshKey((key) => key + 1);
        }}
      />
    </section>
  );
}
