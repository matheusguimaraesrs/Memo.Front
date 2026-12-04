import DollarQuoteCard from "./DollarQuoteCard";
import SalesDashboard from "./SalesDashboard";
import SalesRankings from "./SalesRankings";

export default function HomePage() {
  return (
    <section aria-label="Visão geral" className="mx-auto w-full max-w-7xl">
      <DollarQuoteCard />
      <SalesDashboard />
      <SalesRankings />
    </section>
  );
}
