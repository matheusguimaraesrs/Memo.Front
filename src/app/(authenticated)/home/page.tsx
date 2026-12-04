import DollarQuoteCard from "./DollarQuoteCard";
import MonthlySalesChart from "./MonthlySalesChart";
import SalesDashboard from "./SalesDashboard";
import SalesGoalsCard from "./SalesGoalsCard";
import SalesPerformanceCard from "./SalesPerformanceCard";
import SalesRankings from "./SalesRankings";
import SellerPerformanceCard from "./SellerPerformanceCard";

export default function HomePage() {
  return (
    <section aria-label="Desempenho de vendas" className="mx-auto w-full max-w-7xl">
      <div className="flex flex-col gap-4 lg:flex-row">
        <SalesPerformanceCard />
        <DollarQuoteCard />
      </div>
      <SalesDashboard />
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <MonthlySalesChart />
        </div>
        <SalesGoalsCard />
      </div>
      <SalesRankings />
      <SellerPerformanceCard />
    </section>
  );
}
