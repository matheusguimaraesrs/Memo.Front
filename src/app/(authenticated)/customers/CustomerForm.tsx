"use client";

import { useId, useState, type FormEvent } from "react";
import {
  BRAZILIAN_STATES,
  type BrazilianState,
  type Customer,
  type CustomerAddress,
  type CustomerInput,
} from "@/src/types/customer";

interface CustomerFormProps {
  customer?: Customer;
  onSubmit: (data: CustomerInput) => Promise<void>;
  onCancel: () => void;
}

const EMPTY_ADDRESS: CustomerAddress = {
  postalCode: "",
  number: "",
  street: "",
  neighborhood: "",
  city: "",
  state: "AC",
};

export default function CustomerForm({ customer, onSubmit, onCancel }: CustomerFormProps) {
  const nameId = useId();
  const postalCodeId = useId();
  const numberId = useId();
  const streetId = useId();
  const neighborhoodId = useId();
  const cityId = useId();
  const stateId = useId();
  const [name, setName] = useState(customer?.name ?? "");
  const [address, setAddress] = useState<CustomerAddress>(
    customer?.address ?? EMPTY_ADDRESS,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateAddress<Key extends keyof CustomerAddress>(
    key: Key,
    value: CustomerAddress[Key],
  ) {
    setAddress((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmedName = name.trim();
    const trimmedAddress = {
      ...address,
      postalCode: address.postalCode.trim(),
      number: address.number.trim(),
      street: address.street.trim(),
      neighborhood: address.neighborhood.trim(),
      city: address.city.trim(),
    };

    if (!trimmedName || Object.values(trimmedAddress).some((value) => !value)) {
      setError("Preencha todos os campos.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ name: trimmedName, address: trimmedAddress });
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : `Não foi possível ${customer ? "atualizar" : "criar"} o cliente.`,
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
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={postalCodeId} className="block text-sm font-medium">CEP</label>
          <input
            id={postalCodeId}
            name="postalCode"
            inputMode="numeric"
            pattern="[0-9]{8}"
            title="Informe os 8 dígitos do CEP."
            required
            maxLength={8}
            autoComplete="postal-code"
            value={address.postalCode}
            onChange={(event) => updateAddress("postalCode", event.target.value.replace(/\D/g, "").slice(0, 8))}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={numberId} className="block text-sm font-medium">Número</label>
          <input
            id={numberId}
            name="number"
            required
            maxLength={20}
            value={address.number}
            onChange={(event) => updateAddress("number", event.target.value)}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={streetId} className="block text-sm font-medium">Rua</label>
        <input
          id={streetId}
          name="street"
          required
          maxLength={150}
          autoComplete="address-line1"
          value={address.street}
          onChange={(event) => updateAddress("street", event.target.value)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={neighborhoodId} className="block text-sm font-medium">Bairro</label>
          <input
            id={neighborhoodId}
            name="neighborhood"
            required
            maxLength={100}
            value={address.neighborhood}
            onChange={(event) => updateAddress("neighborhood", event.target.value)}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor={cityId} className="block text-sm font-medium">Cidade</label>
          <input
            id={cityId}
            name="city"
            required
            maxLength={100}
            autoComplete="address-level2"
            value={address.city}
            onChange={(event) => updateAddress("city", event.target.value)}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={stateId} className="block text-sm font-medium">Estado</label>
        <select
          id={stateId}
          name="state"
          required
          value={address.state}
          onChange={(event) => updateAddress("state", event.target.value as BrazilianState)}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        >
          {BRAZILIAN_STATES.map((state) => (
            <option key={state} value={state}>{state}</option>
          ))}
        </select>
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
          {saving ? "Salvando..." : customer ? "Salvar alterações" : "Criar cliente"}
        </button>
      </div>
    </form>
  );
}
