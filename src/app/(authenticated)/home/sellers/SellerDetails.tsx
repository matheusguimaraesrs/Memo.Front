import type { SellerMonthEntry, SellerPerformanceEntry } from "@/src/types/dashboard";
import { getMonthName } from "../monthName";
import { countFormatter, currencyFormatter } from "./format";
import MonthlyBars from "./MonthlyBars";

const NUMBER = "whitespace-nowrap py-3 pl-4 text-right tabular-nums";

function sum(months: SellerMonthEntry[]) {
  return months.reduce(
    (total, month) => ({
      orders: total.orders + month.orders,
      sales: total.sales + month.sales,
      salesAmount: total.salesAmount + month.salesAmount,
      profit: total.profit + month.profit,
      cancelledOrders: total.cancelledOrders + month.cancelledOrders,
    }),
    { orders: 0, sales: 0, salesAmount: 0, profit: 0, cancelledOrders: 0 },
  );
}

function cells(values: ReturnType<typeof sum>) {
  return (
    <>
      <td className={NUMBER}>{countFormatter.format(values.orders)}</td>
      <td className={NUMBER}>{countFormatter.format(values.sales)}</td>
      <td className={NUMBER}>{countFormatter.format(values.cancelledOrders)}</td>
      <td className={NUMBER}>{currencyFormatter.format(values.salesAmount)}</td>
      <td className={NUMBER}>{currencyFormatter.format(values.profit)}</td>
    </>
  );
}

export default function SellerDetails({ seller, year, currentMonth }: {
  seller: SellerPerformanceEntry;
  year: number;
  currentMonth: number;
}) {
  const total = sum(seller.months);
  const elapsed = seller.months.filter((month) => month.month <= currentMonth);
  const indicators = [
    ["Vendido no ano", currencyFormatter.format(total.salesAmount)],
    ["Lucro no ano", currencyFormatter.format(total.profit)],
    ["Ticket médio", currencyFormatter.format(total.sales > 0 ? total.salesAmount / total.sales : 0)],
    ["Pedidos", countFormatter.format(total.orders)],
    ["Faturados", countFormatter.format(total.sales)],
    ["Cancelados", countFormatter.format(total.cancelledOrders)],
  ];

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {indicators.map(([term, value]) => (
          <div key={term} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <dt className="text-sm text-muted">{term}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 xl:grid-cols-2">
        <MonthlyBars
          title={`Vendas por mês em ${year}`}
          color="var(--series-billed)"
          values={seller.months.map((month) => ({ month: month.month, value: month.salesAmount }))}
          format={currencyFormatter.format}
        />
        <MonthlyBars
          title={`Lucro por mês em ${year}`}
          color="var(--series-paid)"
          values={seller.months.map((month) => ({ month: month.month, value: month.profit }))}
          format={currencyFormatter.format}
        />
      </div>

      <section aria-label="Detalhamento mensal" className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:px-7">
        <h3 className="mb-4 text-sm font-semibold">Detalhamento mensal</h3>
        <div tabIndex={0} role="region" aria-label="Tabela mensal do vendedor" className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-xs text-muted">
              <tr className="border-b border-border">
                <th scope="col" className="pb-2 text-left font-medium">Mês</th>
                {["Pedidos", "Faturados", "Cancelados", "Vendido", "Lucro"].map((title) => (
                  <th key={title} scope="col" className="pb-2 pl-4 text-right font-medium">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {elapsed.map((month) => (
                <tr key={month.month} className="border-b border-border">
                  <th scope="row" className="w-full py-3 text-left font-medium capitalize">{getMonthName(month.month)}</th>
                  {cells(month)}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="py-3 text-left font-semibold">Total</th>
                {cells(total)}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
