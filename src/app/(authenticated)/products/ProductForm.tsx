"use client";

import { useId, useState, type FormEvent } from "react";
import type { Company } from "@/src/types/company";
import type { Product, ProductInput } from "@/src/types/product";
import FieldError from "@/src/components/ui/FieldError";
import { formatDecimalInput, parseDecimal } from "@/src/utils/pricing";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";

interface ProductFormProps {
  product?: Product;
  lines: string[];
  companies: Company[];
  companiesLoading: boolean;
  companiesError: string | null;
  onSubmit: (data: ProductInput) => Promise<void>;
  onCancel: () => void;
}

export default function ProductForm({
  product,
  lines,
  companies,
  companiesLoading,
  companiesError,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const nameId = useId();
  const descriptionId = useId();
  const codeId = useId();
  const lineId = useId();
  const lineListId = useId();
  const weightId = useId();
  const companyIdFieldId = useId();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [code, setCode] = useState(product?.code ?? "");
  const [line, setLine] = useState(product?.line ?? "");
  const [weight, setWeight] = useState(
    product?.weightKg ? formatDecimalInput(product.weightKg) : "",
  );
  const [companyId, setCompanyId] = useState(product?.companyId ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const currentCompanyAvailable = companies.some((company) => company.id === product?.companyId);
  const nameErrors = getFieldValidationErrors(fieldErrors, "Name");
  const descriptionErrors = getFieldValidationErrors(fieldErrors, "Description");
  const codeErrors = getFieldValidationErrors(fieldErrors, "Code");
  const lineErrors = getFieldValidationErrors(fieldErrors, "Line");
  const weightErrors = getFieldValidationErrors(fieldErrors, "WeightKg");
  const companyErrors = getFieldValidationErrors(fieldErrors, "CompanyId");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const parsedWeight = parseDecimal(weight);
    if (!(parsedWeight > 0)) {
      setFieldErrors({ WeightKg: ["Informe um peso maior que zero."] });
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        code: code.trim(),
        line: line.trim(),
        name: name.trim(),
        description: description.trim() || null,
        weightKg: parsedWeight,
        companyId: companyId || null,
      });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const hasFieldErrors = ["Code", "Line", "Name", "Description", "WeightKg", "CompanyId"]
          .some((field) => getFieldValidationErrors(validationErrors, field).length > 0);

        if (hasFieldErrors) {
          setFieldErrors(validationErrors);
        } else {
          setError(submitError.message);
        }
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : `Não foi possível ${product ? "atualizar" : "criar"} o produto.`,
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {companiesError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Não foi possível carregar as empresas: {companiesError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={codeId} className="block text-sm font-medium">Código</label>
          <input
            id={codeId}
            name="code"
            required
            maxLength={20}
            value={code}
            aria-invalid={codeErrors.length > 0}
            aria-describedby={codeErrors.length > 0 ? `${codeId}-errors` : undefined}
            onChange={(event) => {
              setCode(event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "Code"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${codeId}-errors`} messages={codeErrors} />
        </div>

        <div className="space-y-2">
          <label htmlFor={lineId} className="block text-sm font-medium">Linha</label>
          <input
            id={lineId}
            name="line"
            required
            maxLength={50}
            list={lineListId}
            value={line}
            aria-invalid={lineErrors.length > 0}
            aria-describedby={lineErrors.length > 0 ? `${lineId}-errors` : undefined}
            onChange={(event) => {
              setLine(event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "Line"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${lineId}-errors`} messages={lineErrors} />
        </div>
      </div>
      <datalist id={lineListId}>
        {lines.map((option) => <option key={option} value={option} />)}
      </datalist>

      <div className="space-y-2">
        <label htmlFor={nameId} className="block text-sm font-medium">Nome</label>
        <input
          id={nameId}
          name="name"
          required
          maxLength={150}
          value={name}
          aria-invalid={nameErrors.length > 0}
          aria-describedby={nameErrors.length > 0 ? `${nameId}-errors` : undefined}
          onChange={(event) => {
            setName(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "Name"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${nameId}-errors`} messages={nameErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={descriptionId} className="block text-sm font-medium">
          Descrição
        </label>
        <textarea
          id={descriptionId}
          name="description"
          rows={3}
          value={description}
          aria-invalid={descriptionErrors.length > 0}
          aria-describedby={descriptionErrors.length > 0 ? `${descriptionId}-errors` : undefined}
          onChange={(event) => {
            setDescription(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "Description"));
          }}
          disabled={saving}
          className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${descriptionId}-errors`} messages={descriptionErrors} />
        <p className="text-xs text-muted">Máximo de 255 caracteres. Campo opcional.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor={weightId} className="block text-sm font-medium">Peso por unidade (kg)</label>
        <input
          id={weightId}
          name="weightKg"
          required
          inputMode="decimal"
          placeholder="Ex.: 25 ou 2,2"
          value={weight}
          aria-invalid={weightErrors.length > 0}
          aria-describedby={weightErrors.length > 0 ? `${weightId}-errors` : undefined}
          onChange={(event) => {
            setWeight(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "WeightKg"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${weightId}-errors`} messages={weightErrors} />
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
          aria-invalid={companyErrors.length > 0}
          aria-describedby={companyErrors.length > 0 ? `${companyIdFieldId}-errors` : undefined}
          onChange={(event) => {
            setCompanyId(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "CompanyId"));
          }}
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
        <FieldError id={`${companyIdFieldId}-errors`} messages={companyErrors} />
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
