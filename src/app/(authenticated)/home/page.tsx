import DollarQuoteCard from "./DollarQuoteCard";
import SalesDashboard from "./SalesDashboard";
import SalesPerformanceCard from "./SalesPerformanceCard";
import SalesRankings from "./SalesRankings";

export default function HomePage() {
  return (
    <section aria-label="Visão geral" className="mx-auto w-full max-w-7xl">
      <h2 className="mb-4 text-2xl font-bold tracking-tight">Desempenho de vendas</h2>
      <div className="flex flex-col gap-4 lg:flex-row">
        <SalesPerformanceCard />
        <DollarQuoteCard />
      </div>
      <SalesDashboard />
      <SalesRankings />
    </section>
  );
}
