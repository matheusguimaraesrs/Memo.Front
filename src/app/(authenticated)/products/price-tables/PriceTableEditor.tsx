"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import DataTable from "@/src/components/ui/DataTable";
import { priceTablesService } from "@/src/services/priceTables";
import { productsService } from "@/src/services/products";
import type { PriceTable, PriceTableItem } from "@/src/types/priceTable";
import type { Product } from "@/src/types/product";
import { formatDecimalInput, formatWeight, getTierLabel, parseDecimal } from "@/src/utils/pricing";

// Faixas usadas ao criar a primeira tabela de uma empresa.
const DEFAULT_TIERS = [0, 300, 600, 5000];
const MAX_TIERS = 10;
const FULL_LOAD = "fullLoad";
const inputClassName =
  "rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50";

interface TierDraft {
  key: string;
  start: string;
}

// Preços digitados por produto, indexados pela chave da faixa ou por FULL_LOAD.
type PriceDrafts = Record<string, Record<string, string>>;

interface Draft {
  name: string;
  referenceMonth: string;
  tiers: TierDraft[];
  hasFullLoad: boolean;
  /** Último peso aceito pela última faixa, como na tabela impressa; vazio se não há teto. */
  ceiling: string;
  prices: PriceDrafts;
}

interface PriceTableEditorProps {
  companyId: string;
  onDirtyChange: (dirty: boolean) => void;
}

function createDraft(table: PriceTable | null): Draft {
  const tiers = (table?.tierStartsKg ?? DEFAULT_TIERS).map((start, index) => ({
    key: `tier-${index}`,
    start: formatDecimalInput(start),
  }));
  const prices: PriceDrafts = {};
  for (const item of table?.items ?? []) {
    prices[item.productId] = Object.fromEntries([
      ...tiers.map((tier, index) => [tier.key, formatDecimalInput(item.tierPrices[index], 2)]),
      [FULL_LOAD, item.fullLoadPrice === null ? "" : formatDecimalInput(item.fullLoadPrice, 2)],
    ]);
  }
  const today = new Date();
  return {
    name: table?.name ?? "",
    referenceMonth: table?.referenceMonth.slice(0, 7) ??
      `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`,
    tiers,
    hasFullLoad: table?.hasFullLoad ?? false,
    ceiling: table?.fullLoadFromKg ? formatDecimalInput(table.fullLoadFromKg - 1) : "",
    prices,
  };
}

function isValidPrice(value: number) {
  return value > 0 && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

export default function PriceTableEditor({ companyId, onDirtyChange }: PriceTableEditorProps) {
  const nextTierKey = useRef(MAX_TIERS);
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exists, setExists] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [productItems, table] = await Promise.all([
          productsService.getAllByCompany(companyId),
          priceTablesService.getByCompany(companyId),
        ]);
        if (cancelled) return;
        setProducts(productItems);
        setExists(table !== null);
        setDraft(createDraft(table));
      } catch (requestError: unknown) {
        if (!cancelled) {
          setLoadError(requestError instanceof Error ? requestError.message : "Não foi possível carregar a tabela.");
        }
      }
    }

    void load();
    return () => { cancelled = true; };
  }, [companyId]);

  if (loadError) return <p role="alert" className="text-red-600">Erro ao carregar a tabela: {loadError}</p>;
  if (!draft) return <p role="status">Carregando tabela de preços...</p>;

  const tierStarts = draft.tiers.map((tier) => parseDecimal(tier.start));
  // O teto só existe para empresas que trabalham com carga fechada.
  const ceiling = draft.hasFullLoad && draft.ceiling.trim() ? parseDecimal(draft.ceiling) : null;
  const fullLoadFromKg = ceiling === null || Number.isNaN(ceiling) ? null : ceiling + 1;
  const columns = [...draft.tiers.map((tier) => tier.key), ...(draft.hasFullLoad ? [FULL_LOAD] : [])];
  const productsByLine = Map.groupBy(products, (product) => product.line);

  function change(patch: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
    setSaved(false);
    setError(null);
    onDirtyChange(true);
  }

  function changePrice(productId: string, column: string, value: string) {
    if (!draft) return;
    change({
      prices: { ...draft.prices, [productId]: { ...draft.prices[productId], [column]: value } },
    });
  }

  function getColumnLabel(index: number) {
    const start = tierStarts[index];
    const next = tierStarts[index + 1];
    if (Number.isNaN(start) || (next !== undefined && Number.isNaN(next))) return `Faixa ${index + 1}`;
    return getTierLabel(tierStarts, index, fullLoadFromKg);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError(null);
    setSaved(false);

    if (!draft.name.trim() || !draft.referenceMonth) {
      setError("Informe o nome da tabela e o mês de referência.");
      return;
    }
    if (tierStarts.some((start, index) => Number.isNaN(start) || (index > 0 && start <= tierStarts[index - 1]))) {
      setError("As faixas de peso devem ser preenchidas em ordem crescente.");
      return;
    }

    if (ceiling !== null && !(Number.isInteger(ceiling) && ceiling >= tierStarts[tierStarts.length - 1])) {
      setError("O teto da última faixa deve ser um peso inteiro, a partir do início dela.");
      return;
    }

    const items: PriceTableItem[] = [];
    for (const product of products) {
      const values = columns.map((column) => draft.prices[product.id]?.[column]?.trim() ?? "");
      // Produto sem nenhum preço fica fora da tabela.
      if (values.every((value) => !value)) continue;
      const parsed = values.map(parseDecimal);
      if (!parsed.every(isValidPrice)) {
        setError(`Preencha todos os preços do produto ${product.code} (${product.name}) com valores válidos.`);
        return;
      }
      items.push({
        productId: product.id,
        tierPrices: parsed.slice(0, draft.tiers.length),
        fullLoadPrice: draft.hasFullLoad ? parsed[parsed.length - 1] : null,
      });
    }

    setSaving(true);
    try {
      await priceTablesService.save(companyId, {
        name: draft.name.trim(),
        referenceMonth: `${draft.referenceMonth}-01`,
        tierStartsKg: tierStarts,
        fullLoadFromKg,
        hasFullLoad: draft.hasFullLoad,
        items,
      });
      setExists(true);
      setSaved(true);
      onDirtyChange(false);
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar a tabela.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {!exists && (
        <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
          Esta empresa ainda não tem tabela de preços.
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        <label className="flex min-w-64 flex-1 flex-col gap-2 text-sm font-medium">
          Nome da tabela
          <input
            value={draft.name}
            maxLength={100}
            onChange={(event) => change({ name: event.target.value })}
            disabled={saving}
            className={inputClassName}
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Mês de referência
          <input
            type="month"
            value={draft.referenceMonth}
            onChange={(event) => change({ referenceMonth: event.target.value })}
            disabled={saving}
            className={inputClassName}
          />
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Faixas de peso do pedido (início de cada faixa{draft.hasFullLoad ? " e teto" : ""}, em kg)</legend>
        <div className="flex flex-wrap items-center gap-2">
          {draft.tiers.map((tier, index) => (
            <div key={tier.key} className="flex items-center gap-1">
              <input
                aria-label={`Início da faixa ${index + 1} em kg`}
                inputMode="decimal"
                value={tier.start}
                onChange={(event) => change({
                  tiers: draft.tiers.map((current) =>
                    current.key === tier.key ? { ...current, start: event.target.value } : current),
                })}
                disabled={saving || index === 0}
                className={`w-24 ${inputClassName}`}
              />
              {index > 0 && (
                <button
                  type="button"
                  aria-label={`Remover faixa ${index + 1}`}
                  title="Remover faixa"
                  onClick={() => change({ tiers: draft.tiers.filter((current) => current.key !== tier.key) })}
                  disabled={saving}
                  className="rounded-lg px-2 py-1 text-muted hover:bg-surface-muted hover:text-red-600"
                >
                  &times;
                </button>
              )}
            </div>
          ))}
          {/* O teto fica sempre depois da última faixa; faixas novas entram antes dele. */}
          {draft.hasFullLoad && (
            <input
              aria-label="Teto da última faixa em kg"
              title="Teto: último peso aceito pela última faixa. Deixe vazio se não houver."
              inputMode="decimal"
              placeholder="Teto"
              value={draft.ceiling}
              onChange={(event) => change({ ceiling: event.target.value })}
              disabled={saving}
              className={`w-24 ${inputClassName}`}
            />
          )}
          <button
            type="button"
            onClick={() => change({ tiers: [...draft.tiers, { key: `tier-${nextTierKey.current++}`, start: "" }] })}
            disabled={saving || draft.tiers.length >= MAX_TIERS}
            className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            Adicionar faixa
          </button>
          <button
            type="button"
            onClick={() => change({ hasFullLoad: !draft.hasFullLoad })}
            disabled={saving}
            className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            {draft.hasFullLoad ? "Desabilitar carga fechada" : "Habilitar carga fechada"}
          </button>
        </div>
        <p className="text-xs text-muted">
          O peso total do pedido define a faixa.
          {draft.hasFullLoad && " Carga fechada é marcada na própria venda e é obrigatória acima do teto."}
        </p>
      </fieldset>

      {products.length === 0 ? (
        <p>
          Esta empresa não tem produtos. <Link href="/products" className="text-primary underline">Cadastrar produtos</Link>.
        </p>
      ) : (
        <div className="space-y-8">
          {[...productsByLine].map(([line, lineProducts]) => (
            <section key={line} aria-label={`Linha ${line}`} className="space-y-2">
              <h3 className="text-base font-semibold">Linha {line}</h3>
              <DataTable fixedMinWidth={`${22 + columns.length * 7.5}rem`}>
                <thead className="border-b border-border bg-surface-muted">
                  <tr>
                    <th scope="col" className="w-24 px-3 py-3">Código</th>
                    <th scope="col" className="px-3 py-3">Produto</th>
                    {draft.tiers.map((tier, index) => (
                      <th key={tier.key} scope="col" className="w-30 px-2 py-3">{getColumnLabel(index)}</th>
                    ))}
                    {draft.hasFullLoad && <th scope="col" className="w-30 px-2 py-3">Carga fechada</th>}
                  </tr>
                </thead>
                <tbody>
                  {lineProducts.map((product) => (
                    <tr key={product.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2">{product.code}</td>
                      <td className="px-3 py-2">
                        {product.name}
                        <span className="block text-xs text-muted">
                          {product.weightKg > 0 ? formatWeight(product.weightKg) : "Sem peso cadastrado"}
                        </span>
                      </td>
                      {columns.map((column, index) => (
                        <td key={column} className="px-2 py-2">
                          <input
                            aria-label={`${column === FULL_LOAD ? "Carga fechada" : getColumnLabel(index)}: ${product.code} ${product.name}`}
                            inputMode="decimal"
                            placeholder="R$"
                            value={draft.prices[product.id]?.[column] ?? ""}
                            onChange={(event) => changePrice(product.id, column, event.target.value)}
                            disabled={saving}
                            className={`w-24 ${inputClassName}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </section>
          ))}
        </div>
      )}

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {saved && <p role="status" className="text-sm text-muted">Tabela salva. Vendas já registradas não foram alteradas.</p>}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar tabela"}
        </button>
      </div>
    </form>
  );
}
