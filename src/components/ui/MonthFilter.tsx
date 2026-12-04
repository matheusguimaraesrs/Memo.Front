"use client";

import { useEffect, useState } from "react";
import type { Month } from "@/src/hooks/useMonthFilter";

interface MonthFilterProps {
  selected: Month | null;
  onChange: (month: Month) => void;
  /** Anos que têm registros no banco. */
  loadYears: () => Promise<number[]>;
  /** Mude para buscar os anos de novo, depois de incluir ou alterar registros. */
  refreshKey?: number;
}

const buttonClassName =
  "min-w-7 rounded-md px-1.5 py-1 text-xs text-muted hover:bg-surface-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40";

function getMonthLabel(month: number) {
  const name = new Date(2000, month - 1, 1).toLocaleDateString("pt-BR", { month: "long" });
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export default function MonthFilter({ selected, onChange, loadYears, refreshKey = 0 }: MonthFilterProps) {
  const [recorded, setRecorded] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadYears().then(
      (years) => {
        if (cancelled) return;
        setRecorded(years);
        setFailed(false);
      },
      (error: unknown) => {
        console.error("Não foi possível carregar os anos disponíveis.", error);
        if (!cancelled) setFailed(true);
      },
    );

    return () => { cancelled = true; };
  }, [loadYears, refreshKey]);

  if (!selected) return null;

  const { year, month } = selected;
  const years = [...new Set([...recorded, year])].sort((left, right) => right - left);
  // As setas simples atravessam a virada do ano quando o ano vizinho tem registros.
  const previous = month > 1 ? { year, month: month - 1 } : years.includes(year - 1) ? { year: year - 1, month: 12 } : null;
  const next = month < 12 ? { year, month: month + 1 } : years.includes(year + 1) ? { year: year + 1, month: 1 } : null;
  const buttons = [
    { symbol: "<<", label: "Janeiro", target: month > 1 ? { year, month: 1 } : null },
    { symbol: "<", label: "Mês anterior", target: previous },
    { symbol: ">", label: "Próximo mês", target: next },
    { symbol: ">>", label: "Dezembro", target: month < 12 ? { year, month: 12 } : null },
  ];

  function renderButton(button: (typeof buttons)[number]) {
    return (
      <button
        key={button.symbol}
        type="button"
        aria-label={button.label}
        title={button.label}
        disabled={!button.target}
        onClick={() => { if (button.target) onChange(button.target); }}
        className={buttonClassName}
      >
        {button.symbol}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <nav aria-label="Paginação por mês" className="flex items-center gap-1 text-sm text-muted">
        {buttons.slice(0, 2).map(renderButton)}
        <span aria-live="polite" className="w-24 text-center">{getMonthLabel(month)}</span>
        {buttons.slice(2).map(renderButton)}
      </nav>
      <select
        aria-label="Ano"
        value={year}
        onChange={(event) => onChange({ year: Number(event.target.value), month })}
        className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
      >
        {years.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      {failed && <p role="alert" className="w-full text-xs text-red-600">Não foi possível carregar os anos disponíveis.</p>}
    </div>
  );
}
