"use client";

import { useId, useState, type FormEvent } from "react";
import type { Company } from "@/src/types/company";
import type { Customer } from "@/src/types/customer";
import type { Sale, SaleInput, SaleType } from "@/src/types/sale";
import type { Seller } from "@/src/types/seller";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";

interface SaleFormProps {
  sale?: Sale;
  customers: Customer[];
  companies: Company[];
  sellers: Seller[];
  referencesLoading: boolean;
  referencesError: string | null;
  onSubmit: (data: SaleInput) => Promise<void>;
  onCancel: () => void;
}

function toLocalDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export default function SaleForm({
  sale,
  customers,
  companies,
  sellers,
  referencesLoading,
  referencesError,
  onSubmit,
  onCancel,
}: SaleFormProps) {
  const customerFieldId = useId();
  const companyFieldId = useId();
  const sellerFieldId = useId();
  const dateFieldId = useId();
  const typeFieldId = useId();
  const amountFieldId = useId();
  const [customerId, setCustomerId] = useState(sale?.customerId ?? "");
  const [companyId, setCompanyId] = useState(sale?.companyId ?? "");
  const [sellerId, setSellerId] = useState(sale?.sellerId ?? "");
  const [saleDate, setSaleDate] = useState(
    sale ? toLocalDateTime(sale.saleDate) : toLocalDateTime(new Date().toISOString()),
  );
  const [typeSale, setTypeSale] = useState<SaleType>(sale?.typeSale ?? "SALE");
  const [amount, setAmount] = useState(
    sale ? String(sale.amount) : "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const customerErrors = getFieldValidationErrors(fieldErrors, "CustomerId");
  const companyErrors = getFieldValidationErrors(fieldErrors, "CompanyId");
  const sellerErrors = getFieldValidationErrors(fieldErrors, "SellerId");
  const dateErrors = getFieldValidationErrors(fieldErrors, "SaleDate");
  const typeErrors = getFieldValidationErrors(fieldErrors, "TypeSale");
  const amountErrors = getFieldValidationErrors(fieldErrors, "Amount");
  const currentCustomerAvailable = customers.some(({ id }) => id === sale?.customerId);
  const currentCompanyAvailable = companies.some(({ id }) => id === sale?.companyId);
  const currentSellerAvailable = sellers.some(({ id }) => id === sale?.sellerId);
  const maximumDateTime = toLocalDateTime(new Date().toISOString());

  function clearFieldError(fieldName: string) {
    setFieldErrors((current) => clearFieldValidationErrors(current, fieldName));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!customerId || !companyId || !sellerId) {
      setError("Selecione o cliente, a empresa e o vendedor.");
      return;
    }

    const parsedSaleDate = new Date(saleDate);
    if (!saleDate || Number.isNaN(parsedSaleDate.getTime())) {
      setError("Informe uma data válida para a venda.");
      return;
    }
    if (parsedSaleDate.getTime() > Date.now()) {
      setError("A data da venda não pode ser futura.");
      return;
    }

    const parsedAmount = typeSale === "FREE_SAMPLE" ? 0 : Number(amount);
    if (typeSale === "SALE" && (!amount || !Number.isFinite(parsedAmount) || parsedAmount <= 0)) {
      setError("Informe um valor maior que zero para a venda.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        customerId,
        companyId,
        sellerId,
        saleDate: parsedSaleDate.toISOString(),
        typeSale,
        amount: parsedAmount,
      });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const fields = ["CustomerId", "CompanyId", "SellerId", "SaleDate", "TypeSale", "Amount"];
        if (fields.some((field) => getFieldValidationErrors(validationErrors, field).length > 0)) {
          setFieldErrors(validationErrors);
        } else {
          setError(submitError.message);
        }
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : `Não foi possível ${sale ? "atualizar" : "criar"} a venda.`,
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {referencesError && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          Não foi possível carregar clientes, empresas ou vendedores: {referencesError}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor={customerFieldId} className="block text-sm font-medium">Cliente</label>
        <select
          id={customerFieldId}
          required
          value={customerId}
          aria-invalid={customerErrors.length > 0}
          aria-describedby={customerErrors.length > 0 ? `${customerFieldId}-errors` : undefined}
          onChange={(event) => {
            setCustomerId(event.target.value);
            clearFieldError("CustomerId");
          }}
          disabled={saving || referencesLoading || Boolean(referencesError)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
        >
          <option value="">{referencesLoading ? "Carregando clientes..." : "Selecione um cliente"}</option>
          {sale && !currentCustomerAvailable && (
            <option value={sale.customerId}>Cliente atual (indisponível)</option>
          )}
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>{customer.name}</option>
          ))}
        </select>
        <FieldError id={`${customerFieldId}-errors`} messages={customerErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={companyFieldId} className="block text-sm font-medium">Empresa</label>
        <select
          id={companyFieldId}
          required
          value={companyId}
          aria-invalid={companyErrors.length > 0}
          aria-describedby={companyErrors.length > 0 ? `${companyFieldId}-errors` : undefined}
          onChange={(event) => {
            setCompanyId(event.target.value);
            clearFieldError("CompanyId");
          }}
          disabled={saving || referencesLoading || Boolean(referencesError)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
        >
          <option value="">{referencesLoading ? "Carregando empresas..." : "Selecione uma empresa"}</option>
          {sale && !currentCompanyAvailable && (
            <option value={sale.companyId}>Empresa atual (indisponível)</option>
          )}
          {companies.map((company) => (
            <option key={company.id} value={company.id}>{company.name}</option>
          ))}
        </select>
        <FieldError id={`${companyFieldId}-errors`} messages={companyErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={sellerFieldId} className="block text-sm font-medium">Vendedor</label>
        <select
          id={sellerFieldId}
          required
          value={sellerId}
          aria-invalid={sellerErrors.length > 0}
          aria-describedby={sellerErrors.length > 0 ? `${sellerFieldId}-errors` : undefined}
          onChange={(event) => {
            setSellerId(event.target.value);
            clearFieldError("SellerId");
          }}
          disabled={saving || referencesLoading || Boolean(referencesError)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
        >
          <option value="">{referencesLoading ? "Carregando vendedores..." : "Selecione um vendedor"}</option>
          {sale && !currentSellerAvailable && (
            <option value={sale.sellerId}>Vendedor atual (indisponível)</option>
          )}
          {sellers.map((seller) => (
            <option key={seller.id} value={seller.id}>{seller.name}</option>
          ))}
        </select>
        <FieldError id={`${sellerFieldId}-errors`} messages={sellerErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={dateFieldId} className="block text-sm font-medium">Data da venda</label>
        <input
          id={dateFieldId}
          type="datetime-local"
          required
          max={maximumDateTime}
          value={saleDate}
          aria-invalid={dateErrors.length > 0}
          aria-describedby={dateErrors.length > 0 ? `${dateFieldId}-errors` : undefined}
          onChange={(event) => {
            setSaleDate(event.target.value);
            clearFieldError("SaleDate");
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        />
        <FieldError id={`${dateFieldId}-errors`} messages={dateErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={typeFieldId} className="block text-sm font-medium">Tipo</label>
        <select
          id={typeFieldId}
          required
          value={typeSale}
          aria-invalid={typeErrors.length > 0}
          aria-describedby={typeErrors.length > 0 ? `${typeFieldId}-errors` : undefined}
          onChange={(event) => {
            const nextType: SaleType =
              event.target.value === "FREE_SAMPLE" ? "FREE_SAMPLE" : "SALE";
            setTypeSale(nextType);
            if (nextType === "FREE_SAMPLE") setAmount("0");
            else if (amount === "0") setAmount("");
            clearFieldError("TypeSale");
            clearFieldError("Amount");
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        >
          <option value="SALE">Venda</option>
          <option value="FREE_SAMPLE">Amostra grátis</option>
        </select>
        <FieldError id={`${typeFieldId}-errors`} messages={typeErrors} />
      </div>

      <div className="space-y-2">
        <label htmlFor={amountFieldId} className="block text-sm font-medium">Valor (R$)</label>
        <input
          id={amountFieldId}
          type="number"
          required
          min={typeSale === "SALE" ? "0.01" : "0"}
          step="0.01"
          value={amount}
          aria-invalid={amountErrors.length > 0}
          aria-describedby={amountErrors.length > 0 ? `${amountFieldId}-errors` : undefined}
          onChange={(event) => {
            setAmount(event.target.value);
            clearFieldError("Amount");
          }}
          disabled={saving || typeSale === "FREE_SAMPLE"}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
        />
        <FieldError id={`${amountFieldId}-errors`} messages={amountErrors} />
        {typeSale === "FREE_SAMPLE" && (
          <p className="text-xs text-muted">Amostras grátis têm valor zero e não geram comissão.</p>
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
          disabled={saving || referencesLoading || Boolean(referencesError)}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Salvando..." : sale ? "Salvar alterações" : "Criar venda"}
        </button>
      </div>
    </form>
  );
}
