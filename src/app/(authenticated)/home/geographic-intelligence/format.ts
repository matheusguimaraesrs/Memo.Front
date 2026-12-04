const integerFormatter = new Intl.NumberFormat("pt-BR");
const percentFormatter = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

export function formatCount(value: number) {
  return integerFormatter.format(value);
}

export function formatShare(part: number, total: number) {
  return percentFormatter.format(total === 0 ? 0 : part / total);
}

export function pluralize(count: number, singular: string, plural: string) {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`;
}
