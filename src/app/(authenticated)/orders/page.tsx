"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import DataTable from "@/src/components/ui/DataTable";
import MonthFilter from "@/src/components/ui/MonthFilter";
import Pagination from "@/src/components/ui/Pagination";
import UpdateButton from "@/src/components/ui/UpdateButton";
import { useMonthFilter } from "@/src/hooks/useMonthFilter";
import { ordersService } from "@/src/services/orders";
import type { OrderPagedResponse, OrderStatus } from "@/src/types/order";
import { formatCurrency, formatWeight } from "@/src/utils/pricing";
import OrderDialogs, { type OrderAction } from "./OrderDialogs";
import { getOrderDateLabel, ORDER_STATUS_LABELS } from "./orderLabels";
import { openOnActivate } from "./openOnActivate";
import { useOrderReferences } from "./useOrderReferences";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export default function OrdersPage() {
  const references = useOrderReferences();
  const period = useMonthFilter();
  const { range } = period;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [status, setStatus] = useState<OrderStatus | "">("OPEN");
  const [refreshKey, setRefreshKey] = useState(0);
  const [result, setResult] = useState<OrderPagedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<OrderAction | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!range) return;
    const selected = range;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await ordersService.getAll(page, pageSize, status || undefined, selected);
        if (cancelled) return;
        // A última linha da página pode ter mudado de situação.
        if (response.items.length === 0 && page > 1) setPage(page - 1);
        else setResult(response);
      } catch (loadError: unknown) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar pedidos.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [page, pageSize, status, range, refreshKey]);

  function open(next: OrderAction) {
    setMessage(null);
    setAction(next);
  }

  const customerNames = new Map(references.customers.map((customer) => [customer.id, customer.name]));
  const companyNames = new Map(references.companies.map((company) => [company.id, company.name]));
  const sellerNames = new Map(references.sellers.map((seller) => [seller.id, seller.name]));

  return (
    <section aria-label="Pedidos" className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <CreateButton onClick={() => open({ type: "create" })}>Novo pedido</CreateButton>
        <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
          <MonthFilter
            selected={period.selected}
            onChange={(next) => { period.select(next); setPage(1); }}
            loadYears={ordersService.getYears}
            refreshKey={refreshKey}
          />
          <select
            aria-label="Filtrar por situação"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | "");
              setPage(1);
            }}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary sm:w-56"
          >
            <option value="">Todas as situações</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>

      {message && <p role="status" className="mb-4 text-sm text-muted">{message}</p>}
      {references.error && <p role="alert" className="mb-4 text-red-600">Erro ao carregar cadastros: {references.error}</p>}
      {loading && <p role="status">Carregando pedidos...</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar pedidos: {error}</p>}
      {!loading && !error && result?.items.length === 0 && <p>Nenhum pedido encontrado neste mês.</p>}

      {!loading && !error && result && result.items.length > 0 && (
        <DataTable>
          <thead className="border-b border-border bg-surface-muted">
            <tr>
              <th scope="col" className="px-4 py-3">Data</th>
              <th scope="col" className="px-4 py-3">Cliente</th>
              <th scope="col" className="px-4 py-3">Empresa</th>
              <th scope="col" className="px-4 py-3">Vendedor</th>
              <th scope="col" className="px-4 py-3">Peso</th>
              <th scope="col" className="px-4 py-3">Valor</th>
              <th scope="col" className="px-4 py-3">Situação</th>
              <th scope="col" className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((order) => (
              <tr
                key={order.id}
                aria-label={`Abrir detalhes do pedido de ${customerNames.get(order.customerId) ?? "cliente"}`}
                {...openOnActivate(() => open({ type: "view", order }))}
                className="cursor-pointer border-b border-border last:border-0 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <td className="px-4 py-3">{getOrderDateLabel(order.orderDate)}</td>
                <td className="px-4 py-3">{customerNames.get(order.customerId) ?? "Cliente indisponível"}</td>
                <td className="px-4 py-3">{companyNames.get(order.companyId) ?? "Empresa indisponível"}</td>
                <td className="px-4 py-3">{sellerNames.get(order.sellerId) ?? "Vendedor indisponível"}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatWeight(order.totalWeightKg)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {formatCurrency(order.amount)}
                  {order.priceWarning && <span className="block max-w-56 whitespace-normal text-xs text-red-500">{order.priceWarning}</span>}
                </td>
                <td className="px-4 py-3">{ORDER_STATUS_LABELS[order.status]}</td>
                <td className="px-4 py-2">
                  <div className="flex items-center justify-end gap-2">
                    {order.status === "OPEN" && (
                      <>
                        <button
                          type="button"
                          onClick={() => open({ type: "bill", order })}
                          className="rounded-xl bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary-hover"
                        >
                          Faturar
                        </button>
                        <UpdateButton label="Alterar pedido" onClick={() => open({ type: "edit", order })} />
                        <button
                          type="button"
                          onClick={() => open({ type: "cancel", order })}
                          className="rounded-lg px-2 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                    {order.saleId && (
                      <Link href={`/sales?venda=${order.saleId}`} className="text-xs text-primary underline">Ver venda</Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        {!loading && !error && result && (
          <Pagination label="Paginação de pedidos" page={result.page} totalPages={result.totalPages} onChange={setPage} />
        )}
        <div className="ml-auto flex items-center justify-end gap-2">
          <label htmlFor="order-page-size" className="text-sm text-muted">Itens por página</label>
          <select
            id="order-page-size"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {PAGE_SIZE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>

      <OrderDialogs
        action={action}
        references={references}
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
