"use client";

import { useId, useState, type FormEvent } from "react";
import type { Company, CompanyInput } from "@/src/types/company";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";

interface CompanyFormProps {
  company?: Company;
  onSubmit: (data: CompanyInput) => Promise<void>;
  onCancel: () => void;
}

export default function CompanyForm({ company, onSubmit, onCancel }: CompanyFormProps) {
  const nameId = useId();
  const commissionId = useId();
  const [name, setName] = useState(company?.name ?? "");
  const [commission, setCommission] = useState(
    company ? String(company.commissionPercentage) : "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const nameErrors = getFieldValidationErrors(fieldErrors, "Name");
  const commissionErrors = getFieldValidationErrors(fieldErrors, "CommissionPercentage");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const trimmedName = name.trim();
    const parsedCommission = commission.trim() === "" ? null : Number(commission);

    setSaving(true);
    try {
      await onSubmit({ name: trimmedName, commissionPercentage: parsedCommission });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const hasFieldErrors = ["Name", "CommissionPercentage"]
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
            : `Não foi possível ${company ? "atualizar" : "criar"} a empresa.`,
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

      <div className="space-y-2">
        <label htmlFor={nameId} className="block text-sm font-medium">Nome</label>
        <input
          id={nameId}
          name="name"
          required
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
        <label htmlFor={commissionId} className="block text-sm font-medium">
          Comissão (%)
        </label>
        <input
          id={commissionId}
          name="commission"
          type="number"
          required
          step="0.01"
          value={commission}
          aria-invalid={commissionErrors.length > 0}
          aria-describedby={commissionErrors.length > 0 ? `${commissionId}-errors` : undefined}
          onChange={(event) => {
            setCommission(event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "CommissionPercentage"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${commissionId}-errors`} messages={commissionErrors} />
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
          disabled={saving}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Salvando..." : company ? "Salvar alterações" : "Criar empresa"}
        </button>
      </div>
    </form>
  );
}
