const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumFractionDigits: 1,
});

// Sem valor no ano anterior não existe percentual, então o selo não aparece.
export default function ChangeBadge({ current, previous, lowerIsBetter = false }: {
  current: number;
  previous: number;
  lowerIsBetter?: boolean;
}) {
  if (previous <= 0) return null;
  const ratio = Math.round(((current - previous) / previous) * 1000) / 1000;
  const style = ratio === 0
    ? "bg-surface-muted text-muted"
    : (ratio > 0) !== lowerIsBetter
      ? "bg-emerald-500/10 text-emerald-500"
      : "bg-red-500/10 text-red-500";

  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${style}`}>
      {ratio !== 0 && <span aria-hidden="true" className="text-[11px]">{ratio > 0 ? "▲" : "▼"}</span>}
      <span className="sr-only">{ratio > 0 ? "Alta de" : ratio < 0 ? "Queda de" : "Estável:"} </span>
      {percentFormatter.format(Math.abs(ratio))}
    </span>
  );
}
