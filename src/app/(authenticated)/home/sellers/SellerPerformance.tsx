"use client";

import { useEffect, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SellerPerformance as Performance } from "@/src/types/dashboard";
import { getMonthName } from "../monthName";
import MonthSummaryTable from "./MonthSummaryTable";
import SellerDetails from "./SellerDetails";

export default function SellerPerformance() {
  const [data, setData] = useState<Performance | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await dashboardService.getSellerPerformance();
        if (!cancelled) setData(response);
      } catch (error: unknown) {
        console.error("Não foi possível carregar o desempenho por vendedor.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  if (failed) return <p role="alert" className="text-sm text-red-600">Não foi possível carregar o desempenho por vendedor.</p>;
  if (!data) return <p role="status" className="text-sm text-muted">Carregando desempenho dos vendedores...</p>;

  const selected = data.sellers.find((seller) => seller.id === selectedId) ?? data.sellers[0];

  return (
    <section aria-label="Desempenho por vendedor" className="mx-auto w-full max-w-7xl space-y-6">
      <section aria-label="Resumo do mês" className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:px-7">
        <header className="mb-4">
          <h2 className="text-sm font-semibold">Resumo do mês</h2>
          <p className="mt-1 text-xs text-muted first-letter:uppercase">
            {getMonthName(data.month)} de {data.year}
          </p>
        </header>
        <MonthSummaryTable data={data} />
      </section>

      {selected ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{selected.name ?? "Vendedor não disponível"}</h2>
            <label className="flex items-center gap-2 text-sm text-muted">
              Vendedor
              <select
                value={selected.id}
                onChange={(event) => setSelectedId(event.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
              >
                {data.sellers.map((seller) => (
                  <option key={seller.id} value={seller.id}>{seller.name ?? "Vendedor não disponível"}</option>
                ))}
              </select>
            </label>
          </div>
          <SellerDetails seller={selected} year={data.year} currentMonth={data.month} />
        </div>
      ) : (
        <p className="text-sm text-muted">Nenhum movimento de vendedores em {data.year}.</p>
      )}
    </section>
  );
}
