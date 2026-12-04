"use client";

import { useEffect, useMemo, useState } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SaleCashFlowEntry } from "@/src/types/dashboard";

type Period = "year" | "month" | "week" | "day";
type Metric = "sales" | "commission";

const metrics: { value: Metric; label: string }[] = [
  { value: "sales", label: "Vendas" },
  { value: "commission", label: "Comissão" },
];

interface ChartBucket {
  key: string;
  label: string;
  date: Date;
  paid: number;
  unpaid: number;
}

interface ChartPoint {
  x: number;
  y: number;
  value: number;
  label: string;
}

interface HoveredPoint {
  point: ChartPoint;
  series: "paid" | "unpaid";
}

const periods: { value: Period; label: string }[] = [
  { value: "year", label: "Ano" },
  { value: "month", label: "Mês" },
  { value: "week", label: "Semana" },
  { value: "day", label: "Dia" },
];

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const compactCurrencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function parseDateOnly(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getPeriodBuckets(referenceDate: Date, period: Period): ChartBucket[] {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  if (period === "year") {
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const date = new Date(today.getFullYear(), monthIndex, 1);
      return {
        key: getMonthKey(date),
        label: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").toUpperCase(),
        date,
        paid: 0,
        unpaid: 0,
      };
    });
  }

  if (period === "month") {
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(today.getFullYear(), today.getMonth(), index + 1);
      return { key: getDateKey(date), label: String(index + 1), date, paid: 0, unpaid: 0 };
    });
  }

  if (period === "week") {
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const weekday = date.toLocaleDateString("pt-BR", { weekday: "short" })
        .replace(".", "")
        .toUpperCase();
      return {
        key: getDateKey(date),
        label: `${weekday} ${date.getDate()}`,
        date,
        paid: 0,
        unpaid: 0,
      };
    });
  }

  return [{
    key: getDateKey(today),
    label: "HOJE",
    date: today,
    paid: 0,
    unpaid: 0,
  }];
}

function getBucketKey(date: Date, period: Period) {
  return period === "year" ? getMonthKey(date) : getDateKey(date);
}

function buildChartBuckets(
  entries: SaleCashFlowEntry[],
  referenceDate: Date,
  period: Period,
) {
  const buckets = getPeriodBuckets(referenceDate, period);
  const bucketByKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const entry of entries) {
    if (entry.isPaid && entry.paidAt) {
      const paidDate = new Date(entry.paidAt);
      if (!Number.isNaN(paidDate.getTime())) {
        const bucket = bucketByKey.get(getBucketKey(paidDate, period));
        if (bucket) bucket.paid += entry.amount;
      }
    } else if (!entry.isPaid) {
      const dueDate = parseDateOnly(entry.dueDate);
      if (dueDate) {
        const bucket = bucketByKey.get(getBucketKey(dueDate, period));
        if (bucket) bucket.unpaid += entry.amount;
      }
    }
  }

  return buckets;
}

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});

function getTotal(entries: SaleCashFlowEntry[], date: Date, period: Period) {
  return buildChartBuckets(entries, date, period)
    .reduce((total, bucket) => total + bucket.paid + bucket.unpaid, 0);
}

function shiftDate(date: Date, period: Period, steps: number) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  if (period === "month") return new Date(year, month - steps, 1);
  return new Date(year, month, day - steps * (period === "week" ? 7 : 1));
}

// Não existe percentual sobre zero, então a base é o último período anterior que teve valor.
function findPreviousValue(
  entries: SaleCashFlowEntry[],
  date: Date,
  period: Period,
  getValue: (bucket: ChartBucket) => number,
) {
  const entryTimes = entries
    .map((entry) => (entry.isPaid && entry.paidAt ? new Date(entry.paidAt) : parseDateOnly(entry.dueDate))?.getTime())
    .filter((time): time is number => time !== undefined && !Number.isNaN(time));
  if (entryTimes.length === 0) return null;

  // Um ano de folga cobre o período que começa antes do primeiro lançamento.
  const limit = new Date(Math.min(...entryTimes));
  limit.setFullYear(limit.getFullYear() - 1);

  for (let steps = 1; ; steps += 1) {
    const previousDate = shiftDate(date, period, steps);
    if (previousDate < limit) return null;
    const value = buildChartBuckets(entries, previousDate, period)
      .reduce((total, bucket) => total + getValue(bucket), 0);
    if (value > 0) return { date: previousDate, value, steps };
  }
}

function getRatio(current: number, previous: number) {
  return Math.round(((current - previous) / previous) * 1000) / 1000;
}

function describePrevious(date: Date, period: Period, steps: number) {
  if (period === "month") {
    return steps === 1
      ? "mês anterior"
      : date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  }
  if (period === "week") {
    return steps === 1 ? "semana anterior" : `semana de ${date.toLocaleDateString("pt-BR")}`;
  }
  return steps === 1 ? "ontem" : date.toLocaleDateString("pt-BR");
}

// Total do período selecionado contra o anterior. Sem histórico, a razão é nula.
// Na visão anual a comparação é mensal: o mês atual contra o anterior.
function getGrowth(entries: SaleCashFlowEntry[], referenceDate: Date, period: Period) {
  const comparedPeriod: Period = period === "year" ? "month" : period;
  const current = getTotal(entries, referenceDate, comparedPeriod);
  const previous = findPreviousValue(entries, referenceDate, comparedPeriod, (bucket) => bucket.paid + bucket.unpaid);
  if (!previous) {
    return current > 0 ? { ratio: null, description: "sem vendas anteriores" } : null;
  }

  return {
    ratio: getRatio(current, previous.value),
    description: describePrevious(previous.date, comparedPeriod, previous.steps),
  };
}

// Um ponto do gráfico contra o anterior: por mês na visão anual, por dia nas demais.
function getPointGrowth(
  entries: SaleCashFlowEntry[],
  bucket: ChartBucket,
  period: Period,
  series: "paid" | "unpaid",
) {
  const bucketPeriod: Period = period === "year" ? "month" : "day";
  const previous = findPreviousValue(entries, bucket.date, bucketPeriod, (item) => item[series]);
  if (!previous) return { ratio: null, reference: null };

  const reference = bucketPeriod === "month"
    ? previous.date.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", "").replace(" de ", "/")
    : previous.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return { ratio: getRatio(bucket[series], previous.value), reference };
}

function formatRatio(ratio: number) {
  const arrow = ratio > 0 ? "▲ " : ratio < 0 ? "▼ " : "";
  return `${arrow}${percentFormatter.format(Math.abs(ratio))}`;
}

function GrowthBadge({ ratio, description }: { ratio: number | null; description: string }) {
  if (ratio === null) {
    return (
      <span className="flex items-center gap-2">
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted">Novo</span>
        <span className="text-xs text-muted">{description}</span>
      </span>
    );
  }

  const style = ratio > 0
    ? "bg-emerald-500/10 text-emerald-500"
    : ratio < 0
      ? "bg-red-500/10 text-red-500"
      : "bg-surface-muted text-muted";
  const label = ratio > 0 ? "Alta de" : ratio < 0 ? "Queda de" : "Estável:";

  return (
    <span className="flex items-center gap-2">
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>
        {ratio !== 0 && <span aria-hidden="true" className="text-[9px]">{ratio > 0 ? "▲" : "▼"}</span>}
        <span className="sr-only">{label} </span>
        {percentFormatter.format(Math.abs(ratio))}
      </span>
      <span className="text-xs text-muted">{description}</span>
    </span>
  );
}

function getSmoothPath(points: ChartPoint[]) {
  if (points.length === 0) return "";
  const first = points[0];
  if (points.length === 1) return `M ${first.x} ${first.y}`;

  let path = `M ${first.x} ${first.y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)];
    const current = points[index];
    const next = points[index + 1];
    const following = points[Math.min(points.length - 1, index + 2)];
    const controlOneX = current.x + (next.x - previous.x) / 6;
    const controlOneY = current.y + (next.y - previous.y) / 6;
    const controlTwoX = next.x - (following.x - current.x) / 6;
    const controlTwoY = next.y - (following.y - current.y) / 6;
    path += ` C ${controlOneX} ${controlOneY}, ${controlTwoX} ${controlTwoY}, ${next.x} ${next.y}`;
  }
  return path;
}

function getAreaPath(linePath: string, points: ChartPoint[], baseline: number) {
  if (!linePath || points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  return `${linePath} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`;
}

function getPeriodDescription(period: Period, date: Date) {
  if (period === "year") return String(date.getFullYear());
  if (period === "month") {
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  }
  if (period === "week") return "semana atual";
  return "hoje";
}

function getBucketDateLabel(date: Date, period: Period) {
  return period === "year"
    ? date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : date.toLocaleDateString("pt-BR");
}

export default function SalesDashboard() {
  const [cashFlow, setCashFlow] = useState<SaleCashFlowEntry[]>([]);
  const [metric, setMetric] = useState<Metric>("sales");
  const [period, setPeriod] = useState<Period>("year");
  const [hoveredPoint, setHoveredPoint] = useState<HoveredPoint | null>(null);
  const [referenceDate, setReferenceDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const cashFlowEntries = await dashboardService.getSalesCashFlow();
        if (active) {
          setCashFlow(cashFlowEntries);
          setReferenceDate(new Date());
        }
      } catch (loadError: unknown) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar os dados do dashboard.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  // Na aba de comissão o gráfico é o mesmo, somando a comissão no lugar do valor da parcela.
  const entries = useMemo(
    () => metric === "commission"
      ? cashFlow.map((entry) => ({ ...entry, amount: entry.commission }))
      : cashFlow,
    [cashFlow, metric],
  );

  const buckets = useMemo(
    () => referenceDate ? buildChartBuckets(entries, referenceDate, period) : [],
    [entries, period, referenceDate],
  );
  const totalPaid = buckets.reduce((total, bucket) => total + bucket.paid, 0);
  const totalUnpaid = buckets.reduce((total, bucket) => total + bucket.unpaid, 0);
  const hasData = totalPaid > 0 || totalUnpaid > 0;
  const growth = referenceDate ? getGrowth(entries, referenceDate, period) : null;

  const chartWidth = 920;
  const chartHeight = 320;
  const left = 64;
  const right = 18;
  const top = 20;
  const bottom = 48;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const baseline = top + plotHeight;
  const maximum = Math.max(0, ...buckets.map((bucket) => Math.max(bucket.paid, bucket.unpaid)));
  const scaleMaximum = maximum > 0 ? maximum * 1.15 : 1;

  function createPoints(values: number[], labels: string[]): ChartPoint[] {
    return values.map((value, index) => ({
      x: buckets.length === 1
        ? left + plotWidth / 2
        : left + (plotWidth * index) / (buckets.length - 1),
      y: top + plotHeight - (value / scaleMaximum) * plotHeight,
      value,
      label: labels[index],
    }));
  }

  const paidPoints = createPoints(
    buckets.map((bucket) => bucket.paid),
    buckets.map((bucket) => getBucketDateLabel(bucket.date, period)),
  );
  const unpaidPoints = createPoints(
    buckets.map((bucket) => bucket.unpaid),
    buckets.map((bucket) => getBucketDateLabel(bucket.date, period)),
  );
  const paidPath = getSmoothPath(paidPoints);
  const unpaidPath = getSmoothPath(unpaidPoints);
  const paidAreaPath = getAreaPath(paidPath, paidPoints, baseline);
  const unpaidAreaPath = getAreaPath(unpaidPath, unpaidPoints, baseline);
  const xLabelInterval = period === "month" ? 5 : 1;
  const periodDescription = referenceDate
    ? getPeriodDescription(period, referenceDate)
    : "";
  const visiblePaidPoints = paidPoints.filter((point) => point.value > 0);
  const visibleUnpaidPoints = unpaidPoints.filter((point) => point.value > 0);
  // Valores iguais ou muito próximos sobrepõem os marcadores; eles são afastados para os dois aparecerem.
  const overlappingX = new Set(
    paidPoints
      .filter((point, index) => point.value > 0 && unpaidPoints[index].value > 0 &&
        Math.abs(point.y - unpaidPoints[index].y) < 8)
      .map((point) => point.x),
  );
  const getOverlapShift = (x: number) => (overlappingX.has(x) ? 5 : 0);
  const tooltipWidth = 184;
  const tooltipHeight = 68;
  const tooltipX = hoveredPoint
    ? Math.max(left + 4, Math.min(
      hoveredPoint.point.x - tooltipWidth / 2,
      chartWidth - right - tooltipWidth,
    ))
    : 0;
  const tooltipY = hoveredPoint
    ? hoveredPoint.point.y - tooltipHeight - 12 >= top
      ? hoveredPoint.point.y - tooltipHeight - 12
      : hoveredPoint.point.y + 12
    : 0;
  const tooltipColor = hoveredPoint?.series === "paid" ? "#10b981" : "#3b82f6";
  const hoveredBucket = hoveredPoint
    ? buckets[(hoveredPoint.series === "paid" ? paidPoints : unpaidPoints)
      .findIndex((point) => point.x === hoveredPoint.point.x)]
    : undefined;
  const tooltipGrowth = hoveredPoint && hoveredBucket
    ? getPointGrowth(entries, hoveredBucket, period, hoveredPoint.series)
    : null;
  const tooltipRatio = tooltipGrowth?.ratio ?? null;
  const tooltipRatioColor = !tooltipRatio ? "var(--muted)" : tooltipRatio > 0 ? "#10b981" : "#ef4444";

  return (
    <section aria-label="Dashboard de vendas" className="mt-8">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4">
            <div role="group" aria-label="Valores do gráfico" className="flex gap-5 border-b border-border">
              {metrics.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={metric === option.value}
                  onClick={() => { setHoveredPoint(null); setMetric(option.value); }}
                  className={`-mb-px border-b-2 pb-2 text-sm transition-colors ${
                    metric === option.value
                      ? "border-blue-600 font-medium"
                      : "border-transparent text-muted hover:text-foreground"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div>
              <p className="text-sm text-muted">
                {metric === "commission" ? "Comissão no período" : "Total no período"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <p className="text-3xl font-semibold tracking-tight">
                  {currencyFormatter.format(totalPaid + totalUnpaid)}
                </p>
                {growth && <GrowthBadge {...growth} />}
              </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>Pagas</span>
                <strong>{currencyFormatter.format(totalPaid)}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-blue-500" />
                <span>Faturadas, em aberto</span>
                <strong>{currencyFormatter.format(totalUnpaid)}</strong>
              </div>
            </div>
          </div>

          <div
            role="group"
            aria-label="Período do gráfico"
            className="inline-flex w-fit rounded-full bg-surface-muted p-1"
          >
            {periods.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={period === option.value}
                onClick={() => setPeriod(option.value)}
                className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                  period === option.value
                    ? "bg-blue-600 font-medium text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-border px-3 py-4 sm:px-5">
          <p className="mb-3 px-2 text-xs text-muted">
            Pagas pela data do recebimento; em aberto pela data de vencimento.
          </p>
          {loading ? (
            <p role="status" className="px-2 py-12 text-center text-sm text-muted">
              Carregando dados de vendas...
            </p>
          ) : error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              Não foi possível carregar o dashboard: {error}
            </p>
          ) : (
            <>
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                  role="img"
                  aria-label={`Gráfico de ${metric === "commission" ? "comissão sobre " : ""}vendas pagas e parcelas em aberto para ${periodDescription}`}
                  className="min-w-[640px] w-full"
                >
                  <defs>
                    <linearGradient id="paid-area-gradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="unpaid-area-gradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                    </linearGradient>
                    <filter id="chart-tooltip-shadow" x="-30%" y="-30%" width="160%" height="180%">
                      <feDropShadow dx="0" dy="5" stdDeviation="8" floodColor="#000000" floodOpacity="0.2" />
                    </filter>
                  </defs>

                  {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
                    const y = top + plotHeight * (1 - fraction);
                    return (
                      <g key={fraction}>
                        <line
                          x1={left}
                          x2={chartWidth - right}
                          y1={y}
                          y2={y}
                          stroke="var(--border)"
                          strokeOpacity="0.55"
                        />
                        <text
                          x={left - 10}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-muted text-[11px]"
                        >
                          {compactCurrencyFormatter.format(scaleMaximum * fraction)}
                        </text>
                      </g>
                    );
                  })}

                  <path d={paidAreaPath} fill="url(#paid-area-gradient)" />
                  <path d={unpaidAreaPath} fill="url(#unpaid-area-gradient)" />
                  <path
                    d={paidPath}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d={unpaidPath}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {visiblePaidPoints.map((point) => (
                    <g key={`paid-${point.x}-${point.y}`}>
                      <circle
                        cx={point.x - getOverlapShift(point.x)}
                        cy={point.y}
                        r="10"
                        fill="transparent"
                        className="cursor-pointer"
                        tabIndex={0}
                        role="img"
                        aria-label={`Recebido em ${point.label}: ${currencyFormatter.format(point.value)}`}
                        onMouseEnter={() => setHoveredPoint({ point, series: "paid" })}
                        onMouseLeave={() => setHoveredPoint(null)}
                        onFocus={() => setHoveredPoint({ point, series: "paid" })}
                        onBlur={() => setHoveredPoint(null)}
                      />
                      <circle
                        cx={point.x - getOverlapShift(point.x)}
                        cy={point.y}
                        r="3.5"
                        fill="#10b981"
                        stroke="var(--surface)"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    </g>
                  ))}
                  {visibleUnpaidPoints.map((point) => (
                    <g key={`unpaid-${point.x}-${point.y}`}>
                      <circle
                        cx={point.x + getOverlapShift(point.x)}
                        cy={point.y}
                        r="10"
                        fill="transparent"
                        className="cursor-pointer"
                        tabIndex={0}
                        role="img"
                        aria-label={`Em aberto em ${point.label}: ${currencyFormatter.format(point.value)}`}
                        onMouseEnter={() => setHoveredPoint({ point, series: "unpaid" })}
                        onMouseLeave={() => setHoveredPoint(null)}
                        onFocus={() => setHoveredPoint({ point, series: "unpaid" })}
                        onBlur={() => setHoveredPoint(null)}
                      />
                      <circle
                        cx={point.x + getOverlapShift(point.x)}
                        cy={point.y}
                        r="3.5"
                        fill="#3b82f6"
                        stroke="var(--surface)"
                        strokeWidth="2"
                        pointerEvents="none"
                      />
                    </g>
                  ))}

                  {hoveredPoint && (
                    <g pointerEvents="none">
                      <rect
                        x={tooltipX}
                        y={tooltipY}
                        width={tooltipWidth}
                        height={tooltipHeight}
                        rx="13"
                        fill="var(--surface)"
                        stroke="var(--border)"
                        filter="url(#chart-tooltip-shadow)"
                      />
                      <circle cx={tooltipX + 17} cy={tooltipY + 19} r="4" fill={tooltipColor} />
                      <text
                        x={tooltipX + 28}
                        y={tooltipY + 23}
                        fill="var(--muted)"
                        fontSize="10"
                        fontWeight="500"
                      >
                        {hoveredPoint.series === "paid" ? "RECEBIDO" : "EM ABERTO"}
                      </text>
                      {tooltipGrowth && (
                        <>
                          <rect
                            x={tooltipX + tooltipWidth - 72}
                            y={tooltipY + 10}
                            width="62"
                            height="18"
                            rx="9"
                            fill={tooltipRatioColor}
                            fillOpacity="0.12"
                          />
                          <text
                            x={tooltipX + tooltipWidth - 41}
                            y={tooltipY + 22.5}
                            textAnchor="middle"
                            fill={tooltipRatioColor}
                            fontSize="10"
                            fontWeight="500"
                          >
                            {tooltipRatio === null ? "Novo" : formatRatio(tooltipRatio)}
                          </text>
                        </>
                      )}
                      <text
                        x={tooltipX + 14}
                        y={tooltipY + 45}
                        fill="var(--foreground)"
                        fontSize="14"
                        fontWeight="600"
                      >
                        {currencyFormatter.format(hoveredPoint.point.value)}
                      </text>
                      <text
                        x={tooltipX + 14}
                        y={tooltipY + 59}
                        fill="var(--muted)"
                        fontSize="10"
                      >
                        {hoveredPoint.point.label}
                        {tooltipGrowth?.reference && ` · ${tooltipGrowth.reference}`}
                      </text>
                    </g>
                  )}

                  {buckets.map((bucket, index) => {
                    const shouldShowLabel = period !== "month" ||
                      index % xLabelInterval === 0 ||
                      index === buckets.length - 1;
                    if (!shouldShowLabel) return null;
                    const x = buckets.length === 1
                      ? left + plotWidth / 2
                      : left + (plotWidth * index) / (buckets.length - 1);
                    return (
                      <text
                        key={bucket.key}
                        x={x}
                        y={chartHeight - 14}
                        textAnchor="middle"
                        className="fill-muted text-[10px]"
                      >
                        {bucket.label}
                      </text>
                    );
                  })}
                </svg>
              </div>
              {!hasData && (
                <p className="px-2 pb-2 text-center text-xs text-muted">
                  Não há parcelas pagas ou em aberto neste período.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
