"use client";

import { useEffect, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SellerPerformance } from "@/src/types/dashboard";
import ChangeBadge from "./ChangeBadge";
import { getMonthName } from "./monthName";

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const countFormatter = new Intl.NumberFormat("pt-BR");
const SELECT = "h-9 rounded-lg border border-border bg-surface px-3 text-sm";
const NUMBER = "whitespace-nowrap py-3 pl-4 text-right tabular-nums";

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

type Period = { year?: number; month?: number };
type Result = { data: SellerPerformance | null; period: Period };

function Table({ data }: { data: SellerPerformance }) {
  const best = Math.max(1, ...data.sellers.map((seller) => seller.commission));
  const total = data.sellers.reduce(
    (sum, seller) => ({
      commission: sum.commission + seller.commission,
      previousCommission: sum.previousCommission + seller.previousCommission,
      sales: sum.sales + seller.sales,
      salesAmount: sum.salesAmount + seller.salesAmount,
      orders: sum.orders + seller.orders,
      cancelledOrders: sum.cancelledOrders + seller.cancelledOrders,
    }),
    { commission: 0, previousCommission: 0, sales: 0, salesAmount: 0, orders: 0, cancelledOrders: 0 },
  );

  function cells(values: typeof total) {
    return (
      <>
        <td className={NUMBER}>
          <span className="inline-flex items-center justify-end gap-2">
            <ChangeBadge current={values.commission} previous={values.previousCommission} />
            <strong>{currencyFormatter.format(values.commission)}</strong>
          </span>
        </td>
        <td className={NUMBER}>{countFormatter.format(values.sales)}</td>
        <td className={NUMBER}>{currencyFormatter.format(values.salesAmount)}</td>
        <td className={NUMBER}>{countFormatter.format(values.orders)}</td>
        <td className={NUMBER}>{countFormatter.format(values.cancelledOrders)}</td>
      </>
    );
  }

  return (
    <div tabIndex={0} role="region" aria-label="Tabela de desempenho por vendedor" className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-border">
            <th scope="col" className="pb-2 text-left font-medium">Vendedor</th>
            {["Comissão recebida", "Vendas faturadas", "Valor vendido", "Pedidos", "Cancelados"].map((title) => (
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
                  <span className="block h-full rounded-full bg-blue-500" style={{ width: `${(seller.commission / best) * 100}%` }} />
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
  const [period, setPeriod] = useState<Period>({});
  const [result, setResult] = useState<Result | null>(null);
  const [years, setYears] = useState<{ first: number; current: number } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await dashboardService.getSellerPerformance(period.year, period.month);
        if (cancelled) return;
        setResult({ data, period });
        // A primeira resposta, sem filtro, é a do ano corrente.
        setYears((known) => known ?? { first: data.firstYear, current: data.year });
      } catch (error: unknown) {
        console.error("Não foi possível carregar o desempenho por vendedor.", error);
        if (!cancelled) setResult({ data: null, period });
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [period]);

  const loading = result?.period !== period;
  const data = result?.data;
  const year = period.year ?? years?.current;
  const comparedYear = year ? year - 1 : null;

  return (
    <section aria-label="Desempenho por vendedor" className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:px-7">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Desempenho por vendedor</h2>
          {comparedYear && <p className="mt-1 text-xs text-muted">Comissão comparada ao mesmo período de {comparedYear}.</p>}
        </div>
        {years && (
          <div className="flex gap-2">
            <select
              aria-label="Mês"
              value={period.month ?? ""}
              onChange={(event) => setPeriod({ year, month: Number(event.target.value) || undefined })}
              className={SELECT}
            >
              <option value="">Ano inteiro</option>
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index} value={index + 1}>{capitalize(getMonthName(index + 1))}</option>
              ))}
            </select>
            <select
              aria-label="Ano"
              value={year}
              onChange={(event) => setPeriod({ year: Number(event.target.value), month: period.month })}
              className={SELECT}
            >
              {Array.from({ length: years.current - years.first + 1 }, (_, index) => years.current - index).map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        )}
      </header>

      {loading ? (
        <p role="status" className="py-6 text-sm text-muted">Carregando desempenho dos vendedores...</p>
      ) : !data ? (
        <p role="alert" className="text-sm text-red-600">Não foi possível carregar o desempenho por vendedor.</p>
      ) : data.sellers.length === 0 ? (
        <p className="py-6 text-sm text-muted">Nenhum movimento de vendedores neste período.</p>
      ) : (
        <Table data={data} />
      )}
    </section>
  );
}
