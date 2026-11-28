"use client";

import { useId, useState, type FormEvent } from "react";
import type { Company } from "@/src/types/company";
import type { Product, ProductInput } from "@/src/types/product";

interface ProductFormProps {
  product?: Product;
  companies: Company[];
  companiesLoading: boolean;
  companiesError: string | null;
  onSubmit: (data: ProductInput) => Promise<void>;
  onCancel: () => void;
}

export default function ProductForm({
  product,
  companies,
  companiesLoading,
  companiesError,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const nameId = useId();
  const descriptionId = useId();
  const unitPriceId = useId();
  const companyIdFieldId = useId();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [unitPrice, setUnitPrice] = useState(
    product ? String(product.unitPrice) : "",
  );
  const [companyId, setCompanyId] = useState(product?.companyId ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentCompanyAvailable = companies.some((company) => company.id === product?.companyId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const parsedUnitPrice = Number(unitPrice);

    if (!trimmedName || !companyId || !Number.isFinite(parsedUnitPrice) || parsedUnitPrice <= 0) {
      setError("Informe o nome, um preço maior que zero e uma empresa.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        description: description.trim() || null,
        unitPrice: parsedUnitPrice,
        companyId,
      });
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : `Não foi possível ${product ? "atualizar" : "criar"} o produto.`,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {companiesError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Não foi possível carregar as empresas: {companiesError}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor={nameId} className="block text-sm font-medium">Nome</label>
        <input
          id={nameId}
          name="name"
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor={descriptionId} className="block text-sm font-medium">
          Descrição
        </label>
        <textarea
          id={descriptionId}
          name="description"
          maxLength={255}
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={saving}
          className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <p className="text-xs text-muted">Máximo de 255 caracteres. Campo opcional.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor={unitPriceId} className="block text-sm font-medium">
          Preço unitário (R$)
        </label>
        <input
          id={unitPriceId}
          name="unitPrice"
          type="number"
          required
          min="0.01"
          step="0.01"
          value={unitPrice}
          onChange={(event) => setUnitPrice(event.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor={companyIdFieldId} className="block text-sm font-medium">
          Empresa
        </label>
        <select
          id={companyIdFieldId}
          name="companyId"
          required
          value={companyId}
          onChange={(event) => setCompanyId(event.target.value)}
          disabled={saving || companiesLoading || companies.length === 0 || Boolean(companiesError)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
        >
          <option value="">
            {companiesLoading ? "Carregando empresas..." : "Selecione uma empresa"}
          </option>
          {product && !currentCompanyAvailable && (
            <option value={product.companyId}>Empresa atual (indisponível)</option>
          )}
          {companies.map((company) => (
            <option key={company.id} value={company.id}>{company.name}</option>
          ))}
        </select>
        {!companiesLoading && !companiesError && companies.length === 0 && (
          <p className="text-xs text-muted">Cadastre uma empresa antes de criar produtos.</p>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving || companiesLoading || companies.length === 0 || Boolean(companiesError)}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Salvando..." : product ? "Salvar alterações" : "Criar produto"}
        </button>
      </div>
    </form>
  );
}
