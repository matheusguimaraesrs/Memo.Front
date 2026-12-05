"use client";

import { useEffect, useState } from "react";
import Modal from "@/src/components/ui/Modal";
import { dashboardService } from "@/src/services/dashboard";
import type { SalesGoals } from "@/src/types/dashboard";
import { formatCurrency } from "@/src/utils/pricing";
import { getMonthName } from "./monthName";
import SalesGoalsForm from "./SalesGoalsForm";

const MONTH_COLOR = "#3b82f6";
const YEAR_COLOR = "#93c5fd";

const percentFormatter = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

function getRatio(achieved: number, goal: number | null) {
  return goal ? achieved / goal : null;
}

// Arredonda para baixo para não anunciar 100% antes de a meta ser batida.
function formatPercent(ratio: number) {
  return percentFormatter.format(Math.floor(ratio * 100) / 100);
}

type GoalPeriod = "month" | "year";

function Ring({ radius, width, ratio, color, label, onActive }: {
  radius: number;
  width: number;
  ratio: number | null;
  color: string;
  label: string;
  onActive: (active: boolean) => void;
}) {
  const filled = Math.min((ratio ?? 0) * 100, 100);
  return (
    <>
      <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--surface-muted)" strokeWidth={width} />
      {filled > 0 && (
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${filled} 100`}
          transform="rotate(-90 80 80)"
        />
      )}
      {/* Área de toque mais larga que o traço, para o anel fino também ser fácil de apontar. */}
      <circle
        cx="80"
        cy="80"
        r={radius}
        fill="none"
        stroke="transparent"
        strokeWidth={17}
        pointerEvents="stroke"
        tabIndex={0}
        role="img"
        aria-label={label}
        className="cursor-pointer outline-none focus-visible:stroke-primary/20"
        onMouseEnter={() => onActive(true)}
        onMouseLeave={() => onActive(false)}
        onFocus={() => onActive(true)}
        onBlur={() => onActive(false)}
      />
    </>
  );
}

function describeGoal(title: string, achieved: number, goal: number | null) {
  const ratio = getRatio(achieved, goal);
  return goal === null || ratio === null
    ? `${title}: sem meta definida. Atingido ${formatCurrency(achieved)}.`
    : `${title}: ${formatPercent(ratio)}. Atingido ${formatCurrency(achieved)} de ${formatCurrency(goal)}.`;
}

function GoalTooltip({ title, color, achieved, goal }: {
  title: string;
  color: string;
  achieved: number;
  goal: number | null;
}) {
  const ratio = getRatio(achieved, goal);
  const rows = [
    ["Atingido", formatCurrency(achieved)],
    ["Meta", goal === null ? "não definida" : formatCurrency(goal)],
    ...(goal === null
      ? []
      : [[achieved > goal ? "Acima da meta" : "Falta", formatCurrency(Math.abs(goal - achieved))]]),
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-xl border border-border bg-surface p-3 text-xs shadow-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          {title}
        </p>
        {ratio !== null && <span className="text-sm font-semibold">{formatPercent(ratio)}</span>}
      </div>
      <dl className="mt-2 space-y-1">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3">
            <dt className="text-muted">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function GoalSummary({ title, color, achieved, goal }: {
  title: string;
  color: string;
  achieved: number;
  goal: number | null;
}) {
  const ratio = getRatio(achieved, goal);
  return (
    <div className="rounded-xl bg-surface-muted p-3">
      <p className="flex items-center gap-2 text-xs text-muted">
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        {title}
      </p>
      <p className="mt-1 text-sm font-semibold">{formatCurrency(achieved)}</p>
      <p className="text-xs text-muted">
        {goal === null || ratio === null ? "sem meta definida" : `de ${formatCurrency(goal)} (${formatPercent(ratio)})`}
      </p>
    </div>
  );
}

export default function SalesGoalsCard() {
  const [goals, setGoals] = useState<SalesGoals | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeRing, setActiveRing] = useState<GoalPeriod | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await dashboardService.getSalesGoals();
        if (!cancelled) {
          setGoals(response);
          setFailed(false);
        }
      } catch (error: unknown) {
        console.error("Não foi possível carregar as metas.", error);
        if (!cancelled) setFailed(true);
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const monthName = goals ? getMonthName(goals.month) : "";
  const monthRatio = goals ? getRatio(goals.monthAchieved, goals.monthGoal) : null;
  const yearRatio = goals ? getRatio(goals.yearAchieved, goals.yearGoal) : null;
  const rings = goals
    ? {
      month: { title: `Meta de ${monthName}`, color: MONTH_COLOR, achieved: goals.monthAchieved, goal: goals.monthGoal },
      year: { title: `Meta de ${goals.year}`, color: YEAR_COLOR, achieved: goals.yearAchieved, goal: goals.yearGoal },
    }
    : null;

  function activate(period: GoalPeriod) {
    return (active: boolean) => setActiveRing(active ? period : null);
  }

  return (
    <section aria-label="Metas" className="h-full rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{goals ? `Meta de ${monthName}` : "Metas"}</h2>
        {goals && <span className="text-xs text-muted">Dia {goals.day} de {goals.daysInMonth}</span>}
      </div>

      {goals ? (
        <>
          <div className="relative mx-auto my-5 size-40">
            <svg viewBox="0 0 160 160" role="group" aria-label="Progresso das metas" className="size-full overflow-visible">
              <Ring
                radius={72}
                width={12}
                ratio={monthRatio}
                color={MONTH_COLOR}
                label={describeGoal(`Meta de ${monthName}`, goals.monthAchieved, goals.monthGoal)}
                onActive={activate("month")}
              />
              <Ring
                radius={55}
                width={6}
                ratio={yearRatio}
                color={YEAR_COLOR}
                label={describeGoal(`Meta de ${goals.year}`, goals.yearAchieved, goals.yearGoal)}
                onActive={activate("year")}
              />
            </svg>
            {activeRing && rings && <GoalTooltip {...rings[activeRing]} />}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-semibold tracking-tight">
                {monthRatio === null ? "—" : formatPercent(monthRatio)}
              </span>
              <span className="text-xs text-muted">{monthRatio === null ? "sem meta" : "da meta"}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GoalSummary title={`Meta de ${monthName}`} color={MONTH_COLOR} achieved={goals.monthAchieved} goal={goals.monthGoal} />
            <GoalSummary title="Meta do ano" color={YEAR_COLOR} achieved={goals.yearAchieved} goal={goals.yearGoal} />
          </div>
          <p className="mt-3 text-center text-xs text-muted">Calculadas sobre a comissão recebida.</p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-4 w-full rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted"
          >
            Definir metas
          </button>
        </>
      ) : !failed && (
        <p role="status" className="mt-4 text-sm text-muted">Carregando metas...</p>
      )}
      {failed && <p role="alert" className="mt-4 text-sm text-red-600">Não foi possível carregar as metas.</p>}

      <Modal open={editing} title={`Metas de ${goals?.year ?? ""}`} onClose={() => setEditing(false)}>
        {editing && goals && (
          <SalesGoalsForm
            goals={goals}
            onCancel={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              setRefreshKey((key) => key + 1);
            }}
          />
        )}
      </Modal>
    </section>
  );
}
