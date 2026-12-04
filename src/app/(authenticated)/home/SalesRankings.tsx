"use client";

import { useEffect, useState, type ReactNode } from "react";
import Modal from "@/src/components/ui/Modal";
import { dashboardService } from "@/src/services/dashboard";
import type { ProductRanking, RevenueShare, SalesRankings as Rankings } from "@/src/types/dashboard";

const TOP_PRODUCTS = 4;
const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumSignificantDigits: 3,
});
const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 0,
});
const unitsFormatter = new Intl.NumberFormat("pt-BR");

function RankingCard({ title, aside, children }: { title: string; aside: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="text-xs text-muted">{aside}</div>
      </header>
      {children}
    </section>
  );
}

function ShareList({ entries, fallbackName }: { entries: RevenueShare[]; fallbackName: string }) {
  if (entries.length === 0) return <p className="text-sm text-muted">Nenhuma venda faturada no ano.</p>;

  return (
    <ul className="space-y-4">
      {entries.map((entry) => (
        <li key={entry.id}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="min-w-0 truncate">{entry.name ?? fallbackName}</span>
            <span className="whitespace-nowrap">
              <strong>{compactCurrencyFormatter.format(entry.amount)}</strong>
              <span className="text-muted"> · {percentFormatter.format(entry.share)}</span>
            </span>
          </div>
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
            <div className="h-full rounded-full bg-blue-500" style={{ width: `${entry.share * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ProductList({ products }: { products: ProductRanking[] }) {
  return (
    <ol className="space-y-3">
      {products.map((product, index) => (
        <li key={product.id} className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-surface-muted text-xs font-semibold text-blue-500"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{product.name ?? "Produto não disponível"}</p>
            <p className="text-xs text-muted">
              {unitsFormatter.format(product.units)} {product.units === 1 ? "unidade" : "unidades"}
            </p>
          </div>
          <strong className="whitespace-nowrap text-xs">{compactCurrencyFormatter.format(product.amount)}</strong>
        </li>
      ))}
    </ol>
  );
}

export default function SalesRankings() {
  const [rankings, setRankings] = useState<Rankings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAllProducts, setShowAllProducts] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadRankings() {
      try {
        const response = await dashboardService.getSalesRankings();
        if (!cancelled) setRankings(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar os rankings.");
        }
      }
    }

    void loadRankings();
    return () => { cancelled = true; };
  }, []);

  if (error) return <p role="alert" className="mt-6 text-sm text-red-600">Erro ao carregar rankings: {error}</p>;
  if (!rankings) return <p role="status" className="mt-6 text-sm text-muted">Carregando rankings...</p>;

  return (
    <div className="mt-6 grid gap-4 lg:grid-cols-3">
      <RankingCard title="Vendas por empresa" aside="% da receita">
        <ShareList entries={rankings.companies} fallbackName="Empresa não disponível" />
      </RankingCard>

      <RankingCard title="Vendas por cliente" aside="% entre os 5 maiores">
        <ShareList entries={rankings.customers} fallbackName="Cliente não disponível" />
      </RankingCard>

      <RankingCard
        title="Ranking dos produtos"
        aside={rankings.products.length > TOP_PRODUCTS && (
          <button type="button" onClick={() => setShowAllProducts(true)} className="text-blue-500 hover:underline">
            Ver todos <span aria-hidden="true">›</span>
          </button>
        )}
      >
        {rankings.products.length === 0
          ? <p className="text-sm text-muted">Nenhuma venda faturada no ano.</p>
          : <ProductList products={rankings.products.slice(0, TOP_PRODUCTS)} />}
      </RankingCard>

      <Modal
        open={showAllProducts}
        title={`Ranking dos produtos em ${rankings.year}`}
        onClose={() => setShowAllProducts(false)}
      >
        <div
          tabIndex={0}
          role="region"
          aria-label="Ranking dos produtos"
          className="max-h-[min(60dvh,28rem)] overflow-y-auto pr-3 [scrollbar-color:var(--muted)_transparent] [scrollbar-width:thin]"
        >
          <ProductList products={rankings.products} />
        </div>
      </Modal>
    </div>
  );
}
