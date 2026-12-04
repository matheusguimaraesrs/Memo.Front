"use client";

import { useEffect, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SalesPerformance } from "@/src/types/dashboard";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const countFormatter = new Intl.NumberFormat("pt-BR");
const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});

// Abaixo de 10, a casa decimal ainda faz diferença.
function formatMonthlyAverage(average: number) {
  return `${countFormatter.format(average < 10 ? average : Math.round(average))} por mês, em média`;
}

// Sem valor no ano anterior não existe percentual, então o selo não aparece.
function ChangeBadge({ current, previous, lowerIsBetter = false }: {
  current: number;
  previous: number;
  lowerIsBetter?: boolean;
}) {
  if (previous <= 0) return null;
  const ratio = Math.round(((current - previous) / previous) * 1000) / 1000;
  const style = ratio === 0
    ? "bg-surface-muted text-muted"
    : (ratio > 0) !== lowerIsBetter
      ? "bg-emerald-500/10 text-emerald-500"
      : "bg-red-500/10 text-red-500";

  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${style}`}>
      {ratio !== 0 && <span aria-hidden="true" className="text-[9px]">{ratio > 0 ? "▲" : "▼"}</span>}
      <span className="sr-only">{ratio > 0 ? "Alta de" : ratio < 0 ? "Queda de" : "Estável:"} </span>
      {percentFormatter.format(Math.abs(ratio))}
    </span>
  );
}

export default function SalesPerformanceCard() {
  const [data, setData] = useState<SalesPerformance | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await dashboardService.getSalesPerformance();
        if (!cancelled) setData(response);
      } catch (error: unknown) {
        console.error("Não foi possível carregar o desempenho de vendas.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  return (
    <section
      aria-label="Desempenho de vendas"
      className="flex-1 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:px-7"
    >
      {data ? (
        <dl className="grid gap-6 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <dt className="text-sm text-muted">Receita total</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-semibold tracking-tight">
                {currencyFormatter.format(data.revenue)}
              </span>
              <ChangeBadge current={data.revenue} previous={data.previousRevenue} />
            </dd>
            <dd className="mt-3 text-xs text-muted">
              Comissão recebida · {data.previousRevenue > 0
                ? `vs. mesmo período de ${data.year - 1}`
                : `nada no mesmo período de ${data.year - 1}`}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Pedidos</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-semibold tracking-tight">{countFormatter.format(data.orders)}</span>
              <ChangeBadge current={data.orders} previous={data.previousOrders} />
            </dd>
            <dd className="mt-3 text-xs text-muted">
              {formatMonthlyAverage(data.monthlyOrderAverage)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Cancelamentos</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-semibold tracking-tight">{countFormatter.format(data.cancelledOrders)}</span>
              <ChangeBadge current={data.cancelledOrders} previous={data.previousCancelledOrders} lowerIsBetter />
            </dd>
            <dd className="mt-3 text-xs text-muted">
              {formatMonthlyAverage(data.monthlyCancelledAverage)}
            </dd>
          </div>
        </dl>
      ) : failed ? (
        <p role="alert" className="text-sm text-red-600">Não foi possível carregar o desempenho de vendas.</p>
      ) : (
        <p role="status" className="text-sm text-muted">Carregando desempenho...</p>
      )}
    </section>
  );
}
