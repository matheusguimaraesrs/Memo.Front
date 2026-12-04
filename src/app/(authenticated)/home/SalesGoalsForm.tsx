"use client";

import { useState, type FormEvent } from "react";
import { dashboardService } from "@/src/services/dashboard";
import type { SalesGoals } from "@/src/types/dashboard";
import { formatCurrency } from "@/src/utils/pricing";

interface SalesGoalsFormProps {
  goals: SalesGoals;
  onSaved: () => void;
  onCancel: () => void;
}

export default function SalesGoalsForm({ goals, onSaved, onCancel }: SalesGoalsFormProps) {
  const [value, setValue] = useState(goals.monthGoal === null ? "" : String(goals.monthGoal));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const yearGoal = (Number(value) || 0) * 12;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await dashboardService.saveSalesGoals({
        year: goals.year,
        monthlyAmount: value === "" ? null : Number(value),
      });
      onSaved();
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : "Não foi possível salvar as metas.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <p className="text-sm text-muted">
        Informe quanto pretende receber de comissão por mês. A meta anual é calculada automaticamente (12 meses).
      </p>
      <label className="block text-sm font-medium">
        Meta mensal (R$)
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm font-normal outline-none focus:border-primary"
        />
      </label>
      <div className="flex justify-between gap-4 border-t border-border pt-4 text-sm">
        <span>Meta anual de {goals.year}</span>
        <strong>{formatCurrency(yearGoal)}</strong>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-3">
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
          {saving ? "Salvando..." : "Salvar meta"}
        </button>
      </div>
    </form>
  );
}
