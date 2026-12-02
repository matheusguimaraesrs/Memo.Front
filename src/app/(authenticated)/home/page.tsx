import SalesDashboard from "./SalesDashboard";

export default function HomePage() {
  return (
    <section aria-label="Início" className="mx-auto w-full max-w-7xl">
      <p className="text-sm font-medium text-muted">Painel</p>
      <p className="mt-2 text-sm text-muted">
        Acompanhe vendas pagas e valores faturados em aberto.
      </p>
      <SalesDashboard />
    </section>
  );
}
