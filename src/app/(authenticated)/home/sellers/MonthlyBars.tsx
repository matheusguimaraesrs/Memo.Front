import { getMonthName } from "../monthName";

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

interface MonthlyBarsProps {
  title: string;
  color: string;
  values: { month: number; value: number }[];
  format: (value: number) => string;
}

export default function MonthlyBars({ title, color, values, format }: MonthlyBarsProps) {
  const maximum = Math.max(1, ...values.map((item) => item.value));

  return (
    <section aria-label={title} className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div tabIndex={0} role="region" aria-label={`Gráfico: ${title}`} className="mt-4 overflow-x-auto">
        <ol className="flex h-52 min-w-[36rem] gap-2">
          {values.map(({ month, value }) => (
            <li
              key={month}
              title={`${getMonthName(month)}: ${format(value)}`}
              className="flex min-w-0 flex-1 flex-col items-center justify-end"
            >
              <span className="sr-only">{getMonthName(month)}: {format(value)}</span>
              <div aria-hidden="true" className="flex w-full flex-1 flex-col items-center justify-end">
                {value > 0 && (
                  <>
                    <span className="mb-1 whitespace-nowrap text-[11px] text-muted">
                      {compactCurrencyFormatter.format(value).replace("R$", "").trim()}
                    </span>
                    {/* O rótulo ocupa o topo; a barra usa o restante da altura. */}
                    <span
                      className="block min-h-1 w-4 rounded-t-md"
                      style={{ height: `${(value / maximum) * 85}%`, backgroundColor: color }}
                    />
                  </>
                )}
              </div>
              <span aria-hidden="true" className="mt-2 w-full border-t border-border pt-1 text-center text-xs uppercase text-muted">
                {getMonthName(month).slice(0, 3)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
