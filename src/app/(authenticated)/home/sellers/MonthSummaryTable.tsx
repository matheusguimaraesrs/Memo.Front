import type { SellerPerformance } from "@/src/types/dashboard";
import { countFormatter, currencyFormatter } from "./format";

const NUMBER = "whitespace-nowrap py-3 pl-4 text-right tabular-nums";

export default function MonthSummaryTable({ data }: { data: SellerPerformance }) {
  const sellers = data.sellers
    .map(({ id, name, months }) => ({ id, name, ...months[data.month - 1] }))
    .filter((seller) => seller.sales > 0 || seller.orders > 0 || seller.cancelledOrders > 0);
  if (sellers.length === 0) return <p className="py-6 text-sm text-muted">Nenhum movimento de vendedores neste mês.</p>;

  const best = Math.max(1, ...sellers.map((seller) => seller.salesAmount));
  const total = sellers.reduce(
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
        <td className={NUMBER}>{countFormatter.format(values.orders)}</td>
        <td className={NUMBER}>{countFormatter.format(values.sales)}</td>
        <td className={NUMBER}>{countFormatter.format(values.cancelledOrders)}</td>
        <td className={NUMBER}>{currencyFormatter.format(values.salesAmount)}</td>
      </>
    );
  }

  return (
    <div tabIndex={0} role="region" aria-label="Tabela de desempenho por vendedor" className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-sm">
        <thead className="text-xs text-muted">
          <tr className="border-b border-border">
            <th scope="col" className="pb-2 text-left font-medium">Vendedor</th>
            {["Pedidos", "Faturados", "Cancelados", "Vendido"].map((title) => (
              <th key={title} scope="col" className="pb-2 pl-4 text-right font-medium">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sellers.map((seller) => (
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
        {sellers.length > 1 && (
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
