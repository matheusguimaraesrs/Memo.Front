import type { PriceSchedule } from "../types/priceTable";

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const weightFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatWeight(weightKg: number) {
  return `${weightFormatter.format(weightKg)} kg`;
}

// Aceita o formato brasileiro ("1.234,56") e o ponto decimal ("1234.56").
export function parseDecimal(value: string): number {
  let text = value.replace(/R\$|\s/g, "");
  if (text.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(text)) {
    text = text.replace(/\./g, "").replace(",", ".");
  }
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : Number.NaN;
}

export function formatDecimalInput(value: number, minimumFractionDigits = 0) {
  return value.toLocaleString("pt-BR", {
    useGrouping: false,
    minimumFractionDigits,
    maximumFractionDigits: 3,
  });
}

// Mesma regra do backend: vale a última faixa cujo início o peso do pedido alcança.
function getTierIndex(tierStartsKg: number[], orderWeightKg: number) {
  let index = tierStartsKg.length - 1;
  while (index > 0 && orderWeightKg < tierStartsKg[index]) index--;
  return index;
}

export function getUnitPrice(schedule: PriceSchedule, orderWeightKg: number, isFullLoad: boolean) {
  return isFullLoad
    ? schedule.fullLoadPrice ?? 0
    : schedule.tierPrices[getTierIndex(schedule.tierStartsKg, orderWeightKg)];
}

export function requiresFullLoad(schedule: PriceSchedule, orderWeightKg: number) {
  return schedule.fullLoadFromKg !== null && orderWeightKg >= schedule.fullLoadFromKg;
}

export function getTierLabel(tierStartsKg: number[], index: number, fullLoadFromKg: number | null = null) {
  const start = tierStartsKg[index];
  const next = tierStartsKg[index + 1] ?? fullLoadFromKg ?? undefined;
  if (next === undefined) return index === 0 ? "Qualquer peso" : `A partir de ${formatWeight(start)}`;
  // Com limites inteiros, mostra "300 a 599 kg" como na tabela impressa.
  const end = Number.isInteger(next) ? formatWeight(next - 1) : `menos de ${formatWeight(next)}`;
  return index === 0 ? `Até ${end}` : `${weightFormatter.format(start)} a ${end}`;
}

export function getAppliedTierLabel(schedule: PriceSchedule, orderWeightKg: number, isFullLoad: boolean) {
  if (isFullLoad) return "Carga fechada";
  if (requiresFullLoad(schedule, orderWeightKg)) return "Acima do teto: exige carga fechada";
  return getTierLabel(
    schedule.tierStartsKg,
    getTierIndex(schedule.tierStartsKg, orderWeightKg),
    schedule.fullLoadFromKg,
  );
}
