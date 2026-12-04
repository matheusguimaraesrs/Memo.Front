"use client";

import { useEffect, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SellerPerformance } from "@/src/types/dashboard";
import { getMonthName } from "./monthName";

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const countFormatter = new Intl.NumberFormat("pt-BR");
const NUMBER = "whitespace-nowrap py-3 pl-4 text-right tabular-nums";

function Table({ data }: { data: SellerPerformance }) {
  const best = Math.max(1, ...data.sellers.map((seller) => seller.salesAmount));
  const total = data.sellers.reduce(
    (sum, seller) => ({
      sales: sum.sales + seller.sales,
      salesAmount: sum.salesAmount + seller.salesAmount,
      orders: sum.orders + seller.orders,
      cancelledOrders: sum.cancelledOrders + seller.cancelledOrders,
    }),
    { sales: 0, salesAmount: 0, orders: 0, cancelledOrders: 0 },
  );

  function cells(values: typeof total) {
    return (
      <>
        <td className={NUMBER}>{countFormatter.format(values.sales)}</td>
        <td className={NUMBER}>{currencyFormatter.format(values.salesAmount)}</td>
        <td className={NUMBER}>{countFormatter.format(values.orders)}</td>
        <td className={NUMBER}>{countFormatter.format(values.cancelledOrders)}</td>
      </>
    );
  }

  return (
    <div tabIndex={0} role="region" aria-label="Tabela de desempenho por vendedor" className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-border">
            <th scope="col" className="pb-2 text-left font-medium">Vendedor</th>
            {["Vendas faturadas", "Valor vendido", "Pedidos", "Cancelados"].map((title) => (
              <th key={title} scope="col" className="pb-2 pl-4 text-right font-medium">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.sellers.map((seller) => (
            <tr key={seller.id} className="border-b border-border">
              <th scope="row" className="w-full min-w-40 py-3 text-left font-medium">
                {seller.name ?? "Vendedor não disponível"}
                <span aria-hidden="true" className="mt-2 block h-1.5 max-w-60 overflow-hidden rounded-full bg-surface-muted">
                  <span className="block h-full rounded-full bg-blue-500" style={{ width: `${(seller.salesAmount / best) * 100}%` }} />
                </span>
              </th>
              {cells(seller)}
            </tr>
          ))}
        </tbody>
        {data.sellers.length > 1 && (
          <tfoot>
            <tr>
              <th scope="row" className="py-3 text-left font-semibold">Total</th>
              {cells(total)}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

export default function SellerPerformanceCard() {
  const [data, setData] = useState<SellerPerformance | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await dashboardService.getSellerPerformance();
        if (!cancelled) setData(response);
      } catch (error: unknown) {
        console.error("Não foi possível carregar o desempenho por vendedor.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  return (
    <section aria-label="Desempenho por vendedor" className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:px-7">
      <header className="mb-4">
        <h2 className="text-sm font-semibold">Desempenho por vendedor</h2>
        {data && (
          <p className="mt-1 text-xs text-muted first-letter:uppercase">
            {getMonthName(data.month)} de {data.year}
          </p>
        )}
      </header>

      {data ? (
        data.sellers.length === 0
          ? <p className="py-6 text-sm text-muted">Nenhum movimento de vendedores neste mês.</p>
          : <Table data={data} />
      ) : failed ? (
        <p role="alert" className="text-sm text-red-600">Não foi possível carregar o desempenho por vendedor.</p>
      ) : (
        <p role="status" className="py-6 text-sm text-muted">Carregando desempenho dos vendedores...</p>
      )}
    </section>
  );
}
