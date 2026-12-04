"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";
import { postalCodesService } from "@/src/services/postalCodes";
import {
  type Customer,
  type CustomerAddress,
  type CustomerInput,
} from "@/src/types/customer";
import { applyMask, maskCellPhone, maskCnpj } from "@/src/utils/masks";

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
  state: "",
};

export default function CustomerForm({ customer, onSubmit, onCancel }: CustomerFormProps) {
  const nameId = useId();
  const cnpjId = useId();
  const contactId = useId();
  const postalCodeId = useId();
  const numberId = useId();
  const streetId = useId();
  const neighborhoodId = useId();
  const cityId = useId();
  const stateId = useId();
  const [name, setName] = useState(customer?.name ?? "");
  const [cnpj, setCnpj] = useState(maskCnpj(customer?.cnpj ?? ""));
  const [contact, setContact] = useState(maskCellPhone(customer?.contact ?? ""));
  const [address, setAddress] = useState<CustomerAddress>(
    customer?.address ?? EMPTY_ADDRESS,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [postalCodeLookupLoading, setPostalCodeLookupLoading] = useState(false);
  const [postalCodeLookupError, setPostalCodeLookupError] = useState<string | null>(null);
  const postalCodeLookupController = useRef<AbortController | null>(null);
  const lastLookedUpPostalCode = useRef<string | null>(null);
  const nameErrors = getFieldValidationErrors(fieldErrors, "Name");
  const cnpjErrors = getFieldValidationErrors(fieldErrors, "Cnpj");
  const contactErrors = getFieldValidationErrors(fieldErrors, "Contact");
  const postalCodeErrors = getFieldValidationErrors(fieldErrors, "PostalCode");
  const postalCodeFieldErrors = [
    ...postalCodeErrors,
    ...(postalCodeLookupError ? [postalCodeLookupError] : []),
  ];
  const numberErrors = getFieldValidationErrors(fieldErrors, "Number");
  const streetErrors = getFieldValidationErrors(fieldErrors, "Street");
  const neighborhoodErrors = getFieldValidationErrors(fieldErrors, "Neighborhood");
  const cityErrors = getFieldValidationErrors(fieldErrors, "City");
  const stateErrors = getFieldValidationErrors(fieldErrors, "State");

  useEffect(() => () => postalCodeLookupController.current?.abort(), []);

  function updateAddress<Key extends keyof CustomerAddress>(
    key: Key,
    value: CustomerAddress[Key],
  ) {
    setAddress((current) => ({ ...current, [key]: value }));
  }

  async function lookupAddressByPostalCode(postalCode: string) {
    if (!/^\d{8}$/.test(postalCode) || lastLookedUpPostalCode.current === postalCode) return;

    postalCodeLookupController.current?.abort();
    const controller = new AbortController();
    const addressAtLookup = address;
    postalCodeLookupController.current = controller;
    lastLookedUpPostalCode.current = postalCode;
    setPostalCodeLookupLoading(true);
    setPostalCodeLookupError(null);

    try {
      const lookup = await postalCodesService.lookup(postalCode, controller.signal);
      if (controller.signal.aborted) return;
      if (!lookup) {
        setPostalCodeLookupError("CEP não encontrado.");
        return;
      }

      setAddress((current) => ({
        ...current,
        street: lookup.street && current.street === addressAtLookup.street
          ? lookup.street
          : current.street,
        neighborhood: lookup.neighborhood && current.neighborhood === addressAtLookup.neighborhood
          ? lookup.neighborhood
          : current.neighborhood,
        city: lookup.city && current.city === addressAtLookup.city
          ? lookup.city
          : current.city,
        state: current.state === addressAtLookup.state ? lookup.state : current.state,
      }));
      setFieldErrors((current) =>
        ["Street", "Neighborhood", "City", "State"].reduce(
          (errors, field) => clearFieldValidationErrors(errors, field),
          current,
        ),
      );
    } catch (lookupError: unknown) {
      if (controller.signal.aborted) return;
      lastLookedUpPostalCode.current = null;
      setPostalCodeLookupError(
        lookupError instanceof Error
          ? lookupError.message
          : "Não foi possível consultar o CEP. Tente novamente.",
      );
    } finally {
      if (!controller.signal.aborted) {
        postalCodeLookupController.current = null;
        setPostalCodeLookupLoading(false);
      }
    }
  }

  function handlePostalCodeChange(value: string) {
    const postalCode = value.replace(/^(\d{5})-(\d{3})$/, "$1$2");
    if (postalCode !== address.postalCode) {
      postalCodeLookupController.current?.abort();
      postalCodeLookupController.current = null;
      lastLookedUpPostalCode.current = null;
      setPostalCodeLookupLoading(false);
    }

    setPostalCodeLookupError(null);
    updateAddress("postalCode", postalCode);
    setFieldErrors((current) => clearFieldValidationErrors(current, "PostalCode"));
    if (/^\d{8}$/.test(postalCode)) {
      void lookupAddressByPostalCode(postalCode);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const trimmedName = name.trim();
    const trimmedAddress = {
      ...address,
      postalCode: address.postalCode.trim(),
      number: address.number.trim(),
      street: address.street.trim(),
      neighborhood: address.neighborhood.trim(),
      city: address.city.trim(),
    };

    setSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        cnpj: cnpj.trim(),
        contact: contact.trim(),
        address: trimmedAddress,
      });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const hasFieldErrors = [
          "Name",
          "Cnpj",
          "Contact",
          "PostalCode",
          "Number",
          "Street",
          "Neighborhood",
          "City",
          "State",
        ].some((field) => getFieldValidationErrors(validationErrors, field).length > 0);

        if (hasFieldErrors) {
          setFieldErrors(validationErrors);
        } else {
          setError(submitError.message);
        }
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : `Não foi possível ${customer ? "atualizar" : "criar"} o cliente.`,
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
          autoComplete="name"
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={cnpjId} className="block text-sm font-medium">CNPJ</label>
          <input
            id={cnpjId}
            name="cnpj"
            required
            placeholder="00.000.000/0000-00"
            value={cnpj}
            aria-invalid={cnpjErrors.length > 0}
            aria-describedby={cnpjErrors.length > 0 ? `${cnpjId}-errors` : undefined}
            onChange={(event) => {
              setCnpj(applyMask(event.target, maskCnpj));
              setFieldErrors((current) => clearFieldValidationErrors(current, "Cnpj"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${cnpjId}-errors`} messages={cnpjErrors} />
        </div>

        <div className="space-y-2">
          <label htmlFor={contactId} className="block text-sm font-medium">Contato</label>
          <input
            id={contactId}
            name="contact"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(00) 90000-0000"
            value={contact}
            aria-invalid={contactErrors.length > 0}
            aria-describedby={contactErrors.length > 0 ? `${contactId}-errors` : undefined}
            onChange={(event) => {
              setContact(applyMask(event.target, maskCellPhone));
              setFieldErrors((current) => clearFieldValidationErrors(current, "Contact"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${contactId}-errors`} messages={contactErrors} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={postalCodeId} className="block text-sm font-medium">CEP</label>
          <input
            id={postalCodeId}
            name="postalCode"
            inputMode="numeric"
            title="Informe os 8 dígitos do CEP."
            required
            autoComplete="postal-code"
            value={address.postalCode}
            aria-invalid={postalCodeFieldErrors.length > 0}
            aria-describedby={[
              ...(postalCodeFieldErrors.length > 0 ? [`${postalCodeId}-errors`] : []),
              ...(postalCodeLookupLoading ? [`${postalCodeId}-status`] : []),
            ].join(" ") || undefined}
            onChange={(event) => handlePostalCodeChange(event.target.value)}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          {postalCodeLookupLoading && (
            <p id={`${postalCodeId}-status`} role="status" className="text-sm text-muted">
              Buscando endereço pelo CEP...
            </p>
          )}
          <FieldError id={`${postalCodeId}-errors`} messages={postalCodeFieldErrors} />
        </div>
        <div className="space-y-2">
          <label htmlFor={numberId} className="block text-sm font-medium">Número</label>
          <input
            id={numberId}
            name="number"
            required
            value={address.number}
            aria-invalid={numberErrors.length > 0}
            aria-describedby={numberErrors.length > 0 ? `${numberId}-errors` : undefined}
            onChange={(event) => {
              updateAddress("number", event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "Number"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${numberId}-errors`} messages={numberErrors} />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={streetId} className="block text-sm font-medium">Rua</label>
        <input
          id={streetId}
          name="street"
          required
          autoComplete="address-line1"
          value={address.street}
          aria-invalid={streetErrors.length > 0}
          aria-describedby={streetErrors.length > 0 ? `${streetId}-errors` : undefined}
          onChange={(event) => {
            updateAddress("street", event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "Street"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${streetId}-errors`} messages={streetErrors} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor={neighborhoodId} className="block text-sm font-medium">Bairro</label>
          <input
            id={neighborhoodId}
            name="neighborhood"
            required
            value={address.neighborhood}
            aria-invalid={neighborhoodErrors.length > 0}
            aria-describedby={neighborhoodErrors.length > 0 ? `${neighborhoodId}-errors` : undefined}
            onChange={(event) => {
              updateAddress("neighborhood", event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "Neighborhood"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${neighborhoodId}-errors`} messages={neighborhoodErrors} />
        </div>
        <div className="space-y-2">
          <label htmlFor={cityId} className="block text-sm font-medium">Cidade</label>
          <input
            id={cityId}
            name="city"
            required
            autoComplete="address-level2"
            value={address.city}
            aria-invalid={cityErrors.length > 0}
            aria-describedby={cityErrors.length > 0 ? `${cityId}-errors` : undefined}
            onChange={(event) => {
              updateAddress("city", event.target.value);
              setFieldErrors((current) => clearFieldValidationErrors(current, "City"));
            }}
            disabled={saving}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
          />
          <FieldError id={`${cityId}-errors`} messages={cityErrors} />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={stateId} className="block text-sm font-medium">Estado (UF)</label>
        <input
          id={stateId}
          name="state"
          required
          value={address.state}
          aria-invalid={stateErrors.length > 0}
          aria-describedby={stateErrors.length > 0 ? `${stateId}-errors` : undefined}
          onChange={(event) => {
            updateAddress("state", event.target.value);
            setFieldErrors((current) => clearFieldValidationErrors(current, "State"));
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <p className="text-sm text-muted">
          Preenchido automaticamente pelo CEP; você também pode editar.
        </p>
        <FieldError id={`${stateId}-errors`} messages={stateErrors} />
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
