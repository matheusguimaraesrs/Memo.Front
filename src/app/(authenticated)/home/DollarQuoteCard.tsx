"use client";

import { useEffect, useState } from "react";
import { exchangeRatesService } from "@/src/services/exchangeRates";
import type { DollarQuote } from "@/src/types/exchangeRate";

const REFRESH_INTERVAL_MS = 30_000;
const rateFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const percentFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export default function DollarQuoteCard() {
  const [quote, setQuote] = useState<DollarQuote | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await exchangeRatesService.getDollarQuote();
        if (!cancelled) {
          setQuote(response);
          setFailed(false);
        }
      } catch (error: unknown) {
        console.error("Não foi possível carregar a cotação do dólar.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    const timer = setInterval(() => void load(), REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const trendColor = !quote || quote.percentChange === 0
    ? "bg-surface-muted text-muted"
    : quote.percentChange > 0
      ? "bg-emerald-500/10 text-emerald-500"
      : "bg-red-500/10 text-red-500";

  return (
    <section
      aria-label="Cotação do dólar"
      className="ml-auto w-full rounded-2xl border border-border bg-surface p-5 shadow-sm sm:w-fit sm:min-w-80 sm:px-7"
    >
      <p className="text-sm text-muted">Dólar hoje</p>
      {quote ? (
        <>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-3xl font-semibold tracking-tight">{rateFormatter.format(quote.bid)}</p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${trendColor}`}>
              {percentFormatter.format(quote.percentChange)}%
            </span>
          </div>
          <p className="mt-3 text-xs text-muted">
            Cotação de {dateFormatter.format(new Date(quote.quotedAt))}
          </p>
        </>
      ) : (
        !failed && <p role="status" className="mt-2 text-sm text-muted">Carregando cotação...</p>
      )}

      {failed && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {quote ? "Não foi possível atualizar a cotação." : "Cotação indisponível no momento."}
        </p>
      )}
    </section>
  );
}
