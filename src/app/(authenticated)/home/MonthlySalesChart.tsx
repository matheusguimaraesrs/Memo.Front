"use client";

import { useEffect, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { MonthlySales, MonthlySalesEntry } from "@/src/types/dashboard";
import { formatCurrency } from "@/src/utils/pricing";
import { getMonthName } from "./monthName";

type Measure = "amount" | "count";
type SeriesKey = Exclude<keyof MonthlySalesEntry, "month">;

const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: "orders", label: "Pedidos", color: "var(--series-orders)" },
  { key: "billed", label: "Faturados", color: "var(--series-billed)" },
  { key: "paid", label: "Pagos", color: "var(--series-paid)" },
  { key: "cancelled", label: "Cancelados", color: "var(--series-cancelled)" },
];
const MEASURES: { value: Measure; label: string }[] = [
  { value: "amount", label: "Valor" },
  { value: "count", label: "Quantidade" },
];
const TICKS = 4;

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const countFormatter = new Intl.NumberFormat("pt-BR");

// Topo do eixo em passos redondos; quantidades nunca usam frações.
function getAxisMaximum(maximum: number, measure: Measure) {
  const rawStep = Math.max(maximum / TICKS, measure === "count" ? 1 : 25);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const factors = measure === "count" && magnitude === 1 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  return (factors.find((factor) => factor * magnitude >= rawStep) ?? 10) * magnitude * TICKS;
}

function formatValue(value: number, measure: Measure) {
  return measure === "amount" ? formatCurrency(value) : countFormatter.format(value);
}

export default function MonthlySalesChart() {
  const [data, setData] = useState<MonthlySales | null>(null);
  const [failed, setFailed] = useState(false);
  const [measure, setMeasure] = useState<Measure>("amount");
  const [activeMonth, setActiveMonth] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await dashboardService.getMonthlySales();
        if (!cancelled) setData(response);
      } catch (error: unknown) {
        console.error("Não foi possível carregar o movimento mensal.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  const maximum = getAxisMaximum(
    Math.max(0, ...(data?.months ?? []).flatMap((month) => SERIES.map(({ key }) => month[key][measure]))),
    measure,
  );
  const ticks = Array.from({ length: TICKS + 1 }, (_, index) => (maximum * (TICKS - index)) / TICKS);
  const active = data?.months.find((month) => month.month === activeMonth);

  return (
    <section aria-label="Movimento mensal" className="flex h-full min-w-0 flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Movimento mensal{data ? ` de ${data.year}` : ""}</h2>
        <div role="group" aria-label="Medida do gráfico" className="inline-flex rounded-full bg-surface-muted p-1">
          {MEASURES.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={measure === option.value}
              onClick={() => setMeasure(option.value)}
              className={`rounded-full px-3 py-1 text-xs transition-colors ${
                measure === option.value ? "bg-blue-600 font-medium text-white" : "text-muted hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: series.color }} />
            {series.label}
          </li>
        ))}
      </ul>

      {data ? (
        <div className="mt-4 flex flex-1 gap-2 overflow-x-auto">
          <div aria-hidden="true" className="flex shrink-0 flex-col pb-6">
            <div className="flex min-h-48 flex-1 flex-col justify-between text-right text-[10px] leading-none text-muted">
              {ticks.map((tick) => (
                <span key={tick}>{measure === "amount" ? compactCurrencyFormatter.format(tick) : countFormatter.format(tick)}</span>
              ))}
            </div>
          </div>
          <div className="relative flex min-w-[34rem] flex-1">
            {data.months.map((month, index) => {
              const name = getMonthName(month.month);
              return (
                <div
                  key={month.month}
                  tabIndex={0}
                  role="img"
                  aria-label={`${name}: ${SERIES.map(({ key, label }) => `${label} ${formatValue(month[key][measure], measure)}`).join(", ")}`}
                  onMouseEnter={() => setActiveMonth(month.month)}
                  onMouseLeave={() => setActiveMonth(null)}
                  onFocus={() => setActiveMonth(month.month)}
                  onBlur={() => setActiveMonth(null)}
                  className="relative flex flex-1 flex-col items-center rounded-lg hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <div className="flex min-h-48 flex-1 items-stretch gap-0.5">
                    {SERIES.map((series) => {
                      const value = month[series.key][measure];
                      return (
                        <div key={series.key} className="relative w-1.5 overflow-hidden rounded-full bg-surface-muted">
                          {value > 0 && (
                            <div
                              className="absolute inset-x-0 bottom-0 min-h-1.5 rounded-full"
                              style={{ height: `${(value / maximum) * 100}%`, backgroundColor: series.color }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <span aria-hidden="true" className="mt-2 h-4 text-[10px] uppercase text-muted">{name.slice(0, 3)}</span>

                  {active?.month === month.month && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-border bg-surface p-3 text-xs shadow-lg ${
                        index < 6 ? "left-full" : "right-full"
                      }`}
                    >
                      <p className="font-semibold capitalize">{name}</p>
                      <dl className="mt-2 space-y-1">
                        {SERIES.map((series) => (
                          <div key={series.key} className="flex items-center justify-between gap-3">
                            <dt className="flex items-center gap-1.5 text-muted">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: series.color }} />
                              {series.label}
                            </dt>
                            <dd className="font-medium">{formatValue(active[series.key][measure], measure)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : failed ? (
        <p role="alert" className="mt-4 text-sm text-red-600">Não foi possível carregar o movimento mensal.</p>
      ) : (
        <p role="status" className="mt-4 text-sm text-muted">Carregando movimento mensal...</p>
      )}
    </section>
  );
}
