"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { Company } from "@/src/types/company";
import type { Customer } from "@/src/types/customer";
import type { Product } from "@/src/types/product";
import type { Sale, SaleInput, SaleType } from "@/src/types/sale";
import type { SaleItem } from "@/src/types/saleItem";
import type { Seller } from "@/src/types/seller";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";

interface SaleFormProps {
  sale?: Sale & { items: SaleItem[] };
  customers: Customer[];
  companies: Company[];
  sellers: Seller[];
  products: Product[];
  referencesLoading: boolean;
  referencesError: string | null;
  onSubmit: (data: SaleInput) => Promise<void>;
  onCancel: () => void;
}

interface SaleItemDraft {
  key: string;
  productId: string;
  quantity: string;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function getTodayLabel() {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date());
}

function getIndexedFieldErrors(
  errors: Record<string, string[]>,
  index: number,
  fieldName: string,
) {
  const suffix = `items[${index}].${fieldName}`.toLowerCase();
  return Object.entries(errors)
    .filter(([key]) => key.toLowerCase().endsWith(suffix))
    .flatMap(([, messages]) => messages);
}

export default function SaleForm({
  sale,
  customers,
  companies,
  sellers,
  products,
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
  const nextItemKey = useRef(0);
  const [step, setStep] = useState<"sale" | "items">("sale");
  const [customerId, setCustomerId] = useState(sale?.customerId ?? "");
  const [companyId, setCompanyId] = useState(sale?.companyId ?? "");
  const [sellerId, setSellerId] = useState(sale?.sellerId ?? "");
  const [typeSale, setTypeSale] = useState<SaleType>(sale?.typeSale ?? "SALE");
  const [items, setItems] = useState<SaleItemDraft[]>(
    () => (sale?.items ?? []).map((item) => ({
      key: item.id,
      productId: item.productId,
      quantity: String(item.quantity),
    })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const customerErrors = getFieldValidationErrors(fieldErrors, "CustomerId");
  const companyErrors = getFieldValidationErrors(fieldErrors, "CompanyId");
  const sellerErrors = getFieldValidationErrors(fieldErrors, "SellerId");
  const dateErrors = getFieldValidationErrors(fieldErrors, "SaleDate");
  const typeErrors = getFieldValidationErrors(fieldErrors, "TypeSale");
  const itemCollectionErrors = getFieldValidationErrors(fieldErrors, "Items");
  const currentCustomerAvailable = customers.some(({ id }) => id === sale?.customerId);
  const currentCompanyAvailable = companies.some(({ id }) => id === sale?.companyId);
  const currentSellerAvailable = sellers.some(({ id }) => id === sale?.sellerId);
  const todayLabel = getTodayLabel();
  const productById = new Map(products.map((product) => [product.id, product]));
  const selectedCompany = companies.find((company) => company.id === companyId);

  function getUnitPrice(productId: string) {
    const historicalItem = sale?.items.find((item) => item.productId === productId);
    return historicalItem?.unitPrice ?? productById.get(productId)?.unitPrice ?? 0;
  }

  function getQuantity(quantity: string) {
    const parsedQuantity = Number(quantity);
    return Number.isInteger(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 0;
  }

  function getItemSubtotal(item: SaleItemDraft) {
    if (typeSale === "FREE_SAMPLE") return 0;
    return getQuantity(item.quantity) * getUnitPrice(item.productId);
  }

  const amount = items.reduce((total, item) => total + getItemSubtotal(item), 0);
  const commission = selectedCompany
    ? Math.round((amount * selectedCompany.commissionPercentage / 100 + Number.EPSILON) * 100) / 100
    : 0;

  function clearFieldError(fieldName: string) {
    setFieldErrors((current) => clearFieldValidationErrors(current, fieldName));
  }

  function clearItemErrors() {
    setFieldErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([key]) => !/^items(?:\[\d+\])?/i.test(key)),
      ),
    );
  }

  function addItem() {
    setItems((current) => [
      ...current,
      { key: `new-${nextItemKey.current++}`, productId: "", quantity: "1" },
    ]);
    clearItemErrors();
  }

  function updateItem(index: number, patch: Partial<Pick<SaleItemDraft, "productId" | "quantity">>) {
    setItems((current) =>
      current.map((item, currentIndex) =>
        currentIndex === index ? { ...item, ...patch } : item,
      ),
    );
    clearItemErrors();
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, currentIndex) => currentIndex !== index));
    clearItemErrors();
  }

  function goToItems() {
    setError(null);
    setFieldErrors({});

    if (!customerId || !companyId || !sellerId) {
      setError("Selecione o cliente, a empresa e o vendedor para continuar.");
      return;
    }

    setStep("items");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!customerId || !companyId || !sellerId) {
      setError("Selecione o cliente, a empresa e o vendedor.");
      return;
    }

    if (items.length === 0) {
      setError("Adicione pelo menos um produto à venda.");
      return;
    }

    const invalidItem = items.some(
      (item) => !item.productId || getQuantity(item.quantity) === 0,
    );
    if (invalidItem) {
      setError("Selecione um produto e informe uma quantidade inteira maior que zero em cada item.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        customerId,
        companyId,
        sellerId,
        saleDate: new Date().toISOString(),
        typeSale,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: getQuantity(item.quantity),
        })),
      });
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const fields = ["CustomerId", "CompanyId", "SellerId", "SaleDate", "TypeSale"];
        const hasItemErrors = Object.keys(validationErrors)
          .some((key) => /^items(?:\[\d+\])?/i.test(key));
        if (
          hasItemErrors ||
          fields.some((field) => getFieldValidationErrors(validationErrors, field).length > 0)
        ) {
          setFieldErrors(validationErrors);
          if (fields.some((field) =>
            getFieldValidationErrors(validationErrors, field).length > 0,
          )) {
            setStep("sale");
          }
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
          Não foi possível carregar clientes, empresas, vendedores ou produtos: {referencesError}
        </p>
      )}

      <ol aria-label="Etapas da venda" className="flex items-center gap-3 text-sm">
        <li aria-current={step === "sale" ? "step" : undefined} className={step === "sale" ? "font-semibold text-primary" : "text-muted"}>
          1. Dados da venda
        </li>
        <li aria-hidden="true" className="text-muted">/</li>
        <li aria-current={step === "items" ? "step" : undefined} className={step === "items" ? "font-semibold text-primary" : "text-muted"}>
          2. Itens
        </li>
      </ol>

      {step === "sale" && <>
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
            const nextCompanyId = event.target.value;
            setCompanyId(nextCompanyId);
            if (nextCompanyId !== companyId) setItems([]);
            clearFieldError("CompanyId");
            clearItemErrors();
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
          type="text"
          value={todayLabel}
          readOnly
          aria-invalid={dateErrors.length > 0}
          aria-describedby={dateErrors.length > 0 ? `${dateFieldId}-errors` : undefined}
          className="w-full rounded-xl border border-border bg-surface-muted px-3 py-2 text-foreground"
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
            setTypeSale(event.target.value === "FREE_SAMPLE" ? "FREE_SAMPLE" : "SALE");
            clearFieldError("TypeSale");
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        >
          <option value="SALE">Venda</option>
          <option value="FREE_SAMPLE">Amostra grátis</option>
        </select>
        <FieldError id={`${typeFieldId}-errors`} messages={typeErrors} />
      </div>
      </>}

      {step === "items" && <>
      <section aria-label="Itens da venda" className="space-y-3 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold">Itens da venda</h3>
          <button
            type="button"
            onClick={addItem}
            disabled={saving || !companyId || referencesLoading || Boolean(referencesError)}
            className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            Adicionar produto
          </button>
        </div>

        {itemCollectionErrors.length > 0 && (
          <FieldError id="sale-items-errors" messages={itemCollectionErrors} />
        )}
        {sale && sale.items.length === 0 && (
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
            Esta venda antiga não possui itens registrados. Adicione os produtos para salvá-la.
          </p>
        )}
        {!companyId && (
          <p className="text-sm text-muted">Selecione uma empresa antes de adicionar produtos.</p>
        )}
        {companyId && products.filter((product) => product.companyId === companyId).length === 0 && (
          <p className="text-sm text-muted">Não há produtos cadastrados para esta empresa.</p>
        )}

        <div className="space-y-3">
          {items.map((item, index) => {
            const selectedProduct = productById.get(item.productId);
            const productOptions = products.filter((product) =>
              product.companyId === companyId &&
              (
                product.id === item.productId ||
                !items.some((other, otherIndex) =>
                  otherIndex !== index && other.productId === product.id,
                )
              ),
            );
            const productErrors = getIndexedFieldErrors(fieldErrors, index, "ProductId");
            const quantityErrors = getIndexedFieldErrors(fieldErrors, index, "Quantity");
            const quantity = getQuantity(item.quantity);
            const unitPrice = getUnitPrice(item.productId);
            const subtotal = getItemSubtotal(item);

            return (
              <div
                key={item.key}
                className="grid grid-cols-1 gap-3 rounded-xl border border-border p-3 sm:grid-cols-2"
              >
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor={`sale-product-${item.key}`} className="block text-xs font-medium text-muted">
                    Produto
                  </label>
                  <select
                    id={`sale-product-${item.key}`}
                    required
                    value={item.productId}
                    aria-invalid={productErrors.length > 0}
                    aria-describedby={productErrors.length > 0 ? `sale-product-${item.key}-errors` : undefined}
                    onChange={(event) => updateItem(index, { productId: event.target.value })}
                    disabled={saving || referencesLoading || Boolean(referencesError)}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
                  >
                    <option value="">
                      {referencesLoading ? "Carregando produtos..." : "Selecione um produto"}
                    </option>
                    {item.productId && !selectedProduct && (
                      <option value={item.productId}>Produto atual (indisponível)</option>
                    )}
                    {productOptions.map((product) => (
                      <option key={product.id} value={product.id}>{product.name}</option>
                    ))}
                  </select>
                  <FieldError id={`sale-product-${item.key}-errors`} messages={productErrors} />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`sale-quantity-${item.key}`} className="block text-xs font-medium text-muted">
                    Quantidade
                  </label>
                  <input
                    id={`sale-quantity-${item.key}`}
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={item.quantity}
                    aria-invalid={quantityErrors.length > 0}
                    aria-describedby={quantityErrors.length > 0 ? `sale-quantity-${item.key}-errors` : undefined}
                    onChange={(event) => updateItem(index, { quantity: event.target.value })}
                    disabled={saving}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  />
                  <FieldError id={`sale-quantity-${item.key}-errors`} messages={quantityErrors} />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-muted">Preço unitário</span>
                  <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm">
                    {item.productId ? currencyFormatter.format(unitPrice) : "—"}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-muted">Subtotal</span>
                  <p className="rounded-xl bg-surface-muted px-3 py-2 text-sm font-medium">
                    {item.productId && quantity > 0 ? currencyFormatter.format(subtotal) : "—"}
                  </p>
                </div>

                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    aria-label="Remover produto"
                    title="Remover produto"
                    onClick={() => removeItem(index)}
                    disabled={saving}
                    className="rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Remover
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {typeSale === "FREE_SAMPLE" && items.length > 0 && (
          <p className="text-xs text-muted">
            O preço unitário é apenas referência; amostras grátis não têm cobrança nem comissão.
          </p>
        )}

        <div className="space-y-2 rounded-xl bg-surface-muted p-4 text-sm">
          <div className="flex justify-between gap-4">
            <span>Total da venda</span>
            <strong>{currencyFormatter.format(amount)}</strong>
          </div>
          <div className="flex justify-between gap-4 text-muted">
            <span>Comissão estimada</span>
            <span>{currencyFormatter.format(commission)}</span>
          </div>
          <p className="text-xs text-muted">
            Total e comissão são recalculados e confirmados pelo servidor.
          </p>
        </div>
      </section>
      </>}

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
        >
          Cancelar
        </button>
        {step === "items" && (
          <button
            type="button"
            onClick={() => { setError(null); setStep("sale"); }}
            disabled={saving}
            className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            Voltar
          </button>
        )}
        {step === "sale" ? (
          <button
            type="button"
            onClick={goToItems}
            disabled={saving || referencesLoading || Boolean(referencesError)}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            Próximo
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving || referencesLoading || Boolean(referencesError)}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Salvando..." : sale ? "Salvar alterações" : "Criar venda"}
          </button>
        )}
      </div>
    </form>
  );
}
