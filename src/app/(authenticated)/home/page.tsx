import DollarQuoteCard from "./DollarQuoteCard";
import SalesDashboard from "./SalesDashboard";

export default function HomePage() {
  return (
    <section aria-label="Início" className="mx-auto w-full max-w-7xl">
      <DollarQuoteCard />
      <SalesDashboard />
    </section>
  );
}
