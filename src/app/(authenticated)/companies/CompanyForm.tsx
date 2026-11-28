"use client";

import { useId, useState, type FormEvent } from "react";
import type { Company, CompanyInput } from "@/src/types/company";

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const parsedCommission = Number(commission);

    if (!trimmedName || !Number.isFinite(parsedCommission) || parsedCommission < 0 || parsedCommission > 100) {
      setError("Informe um nome e uma comissão entre 0% e 100%.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ name: trimmedName, commissionPercentage: parsedCommission });
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : `Não foi possível ${company ? "atualizar" : "criar"} a empresa.`,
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
        <label htmlFor={commissionId} className="block text-sm font-medium">
          Comissão (%)
        </label>
        <input
          id={commissionId}
          name="commission"
          type="number"
          required
          min="0"
          max="100"
          step="0.01"
          value={commission}
          onChange={(event) => setCommission(event.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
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
