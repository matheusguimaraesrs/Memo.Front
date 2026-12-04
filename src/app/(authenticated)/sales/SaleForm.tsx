"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Company } from "@/src/types/company";
import type { Customer } from "@/src/types/customer";
import type { Product } from "@/src/types/product";
import type { Sale, SaleInput, SaleType } from "@/src/types/sale";
import type { SaleItem } from "@/src/types/saleItem";
import type { Seller } from "@/src/types/seller";
import type { Installment } from "@/src/types/installment";
import type { PriceTable } from "@/src/types/priceTable";
import { priceTablesService } from "@/src/services/priceTables";
import { formatWeight, getAppliedTierLabel, getUnitPrice, requiresFullLoad } from "@/src/utils/pricing";
import FieldError from "@/src/components/ui/FieldError";
import {
  ApiError,
  clearFieldValidationErrors,
  getFieldValidationErrors,
} from "@/src/services/api";

/** Preenchimento inicial de um formulário que não edita uma venda, como um pedido. */
export interface SaleFormValues {
  customerId: string;
  companyId: string;
  sellerId: string;
  /** Data ISO; sem ela, vale a data de hoje. */
  date?: string;
  typeSale: SaleType;
  isFullLoad: boolean;
  items: { productId: string; quantity: number }[];
  installmentCount: number;
  firstInstallmentDueDate: string | null;
  installmentIntervalDays: number;
  cashDueDate: string | null;
}

interface SaleFormProps {
  sale?: Sale & { items: SaleItem[]; installments: Installment[] };
  /** "order" grava um pedido (sem nota); "billing" fatura um pedido, criando a venda. */
  mode?: "sale" | "order" | "billing";
  initial?: SaleFormValues;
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

function toLocalDateTime(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function toLocalDate(date: Date) {
  return toLocalDateTime(date).slice(0, 10);
}

function getDateLabel(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "data inválida";
}

function isFutureDate(value: string) {
  return value > toLocalDate(new Date());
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
  mode = "sale",
  initial,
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
  const installmentCountFieldId = useId();
  const firstInstallmentDateFieldId = useId();
  const installmentIntervalFieldId = useId();
  const invoiceNumberFieldId = useId();
  const newProductFieldId = useId();
  const newQuantityFieldId = useId();
  const nextItemKey = useRef(0);
  const isOrder = mode === "order";
  const ofNoun = isOrder ? "do pedido" : "da venda";
  const dateName = isOrder ? "do pedido" : "do faturamento";
  const submitLabel = mode === "billing"
    ? "Faturar pedido"
    : sale || (isOrder && initial) ? "Salvar alterações" : isOrder ? "Criar pedido" : "Criar venda";
  // Valores de partida: a venda em edição ou o pedido informado.
  const source = sale ?? initial;
  const [step, setStep] = useState<"sale" | "items" | "installments" | "invoice">("sale");
  const firstExistingInstallment = sale?.installments
    .slice()
    .sort((left, right) => left.installmentNumber - right.installmentNumber)[0];
  const sourceDate = sale?.saleDate ?? initial?.date;
  const initialSaleDate = toLocalDate(sourceDate ? new Date(sourceDate) : new Date());
  const initialPaymentStartDate = sale?.invoice?.billingDate.slice(0, 10) ??
    initialSaleDate;
  const initialCashDueDate = firstExistingInstallment?.dueDate.slice(0, 10) ??
    source?.cashDueDate?.slice(0, 10) ??
    initialPaymentStartDate;
  const initialFirstInstallmentDueDate = firstExistingInstallment?.dueDate.slice(0, 10) ??
    source?.firstInstallmentDueDate?.slice(0, 10) ??
    initialPaymentStartDate;
  const [installmentPaymentSelected, setInstallmentPaymentSelected] = useState(
    () => (source?.installmentCount ?? 1) > 1,
  );
  const [installmentCount, setInstallmentCount] = useState(
    () => String(source && source.installmentCount > 1 ? source.installmentCount : 2),
  );
  const [firstInstallmentDueDate, setFirstInstallmentDueDate] = useState(
    () => initialFirstInstallmentDueDate >= initialPaymentStartDate
      ? initialFirstInstallmentDueDate
      : initialPaymentStartDate,
  );
  const [installmentIntervalDays, setInstallmentIntervalDays] = useState(
    () => String(source?.installmentIntervalDays || 30),
  );
  const [cashDueDate, setCashDueDate] = useState(
    () => initialCashDueDate >= initialPaymentStartDate
      ? initialCashDueDate
      : initialPaymentStartDate,
  );
  const [customerId, setCustomerId] = useState(source?.customerId ?? "");
  const [companyId, setCompanyId] = useState(source?.companyId ?? "");
  const [sellerId, setSellerId] = useState(source?.sellerId ?? "");
  const [saleDate, setSaleDate] = useState(initialSaleDate);
  const invoiceBillingDate = sale?.invoice?.billingDate.slice(0, 10) ?? saleDate;
  const [typeSale, setTypeSale] = useState<SaleType>(source?.typeSale ?? "SALE");
  const [invoiceNumber, setInvoiceNumber] = useState(sale?.invoice?.invoiceNumber ?? "");
  const [isFullLoad, setIsFullLoad] = useState(source?.isFullLoad ?? false);
  const [loadedPrices, setLoadedPrices] = useState<{
    companyId: string;
    table: PriceTable | null;
    error: string | null;
  } | null>(null);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedQuantity, setSelectedQuantity] = useState("1");
  const [items, setItems] = useState<SaleItemDraft[]>(
    () => (sale?.items ?? initial?.items.map((item) => ({ ...item, id: item.productId })) ?? []).map((item) => ({
      key: item.id,
      productId: item.productId,
      quantity: String(item.quantity),
    })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;

    async function loadPriceTable() {
      try {
        const table = await priceTablesService.getByCompany(companyId);
        if (!cancelled) setLoadedPrices({ companyId, table, error: null });
      } catch (loadError: unknown) {
        if (!cancelled) {
          setLoadedPrices({
            companyId,
            table: null,
            error: loadError instanceof Error ? loadError.message : "Não foi possível carregar os preços.",
          });
        }
      }
    }

    void loadPriceTable();
    return () => { cancelled = true; };
  }, [companyId]);

  const customerErrors = getFieldValidationErrors(fieldErrors, "CustomerId");
  const companyErrors = getFieldValidationErrors(fieldErrors, "CompanyId");
  const sellerErrors = getFieldValidationErrors(fieldErrors, "SellerId");
  const dateErrors = getFieldValidationErrors(fieldErrors, "SaleDate");
  const typeErrors = getFieldValidationErrors(fieldErrors, "TypeSale");
  const invoiceNumberErrors = getFieldValidationErrors(fieldErrors, "InvoiceNumber");
  const itemCollectionErrors = getFieldValidationErrors(fieldErrors, "Items");
  const currentCustomerAvailable = customers.some(({ id }) => id === sale?.customerId);
  const currentCompanyAvailable = companies.some(({ id }) => id === sale?.companyId);
  const currentSellerAvailable = sellers.some(({ id }) => id === sale?.sellerId);
  const hasPaidInstallments = sale?.installments.some((installment) => installment.isPaid) ?? false;
  const maximumDate = toLocalDate(new Date());
  const productById = new Map(products.map((product) => [product.id, product]));
  const selectedCompany = companies.find((company) => company.id === companyId);
  const prices = loadedPrices?.companyId === companyId ? loadedPrices : null;
  const pricesLoading = Boolean(companyId) && prices === null;
  const priceTable = prices?.table ?? null;

  // Itens que já estavam na venda usam os dados gravados nela; os novos usam a tabela atual.
  function getItemData(productId: string) {
    const recorded = sale && sale.companyId === companyId
      ? sale.items.find((item) => item.productId === productId)
      : undefined;
    if (recorded) return recorded;

    const product = productById.get(productId);
    const price = priceTable?.items.find((item) => item.productId === productId);
    if (!product || !price || product.weightKg <= 0) return null;
    return {
      productCode: product.code,
      productLine: product.line,
      productName: product.name,
      unitWeightKg: product.weightKg,
      tierStartsKg: priceTable!.tierStartsKg,
      tierPrices: price.tierPrices,
      fullLoadPrice: price.fullLoadPrice,
      fullLoadFromKg: priceTable!.fullLoadFromKg,
    };
  }

  const companyProducts = products.filter((product) => product.companyId === companyId);
  const availableProducts = companyProducts.filter((product) =>
    getItemData(product.id) !== null &&
    !items.some((item) => item.productId === product.id),
  );
  const unavailableCount = companyProducts.filter((product) => getItemData(product.id) === null).length;
  const availableByLine = Map.groupBy(availableProducts, (product) => product.line);

  function getQuantity(quantity: string) {
    const parsedQuantity = Number(quantity);
    return Number.isInteger(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 0;
  }

  // Soma em gramas para o peso não sofrer arredondamento de ponto flutuante no limite das faixas.
  const totalWeightKg = items.reduce(
    (total, item) =>
      total + getQuantity(item.quantity) * Math.round((getItemData(item.productId)?.unitWeightKg ?? 0) * 1000),
    0,
  ) / 1000;

  // Só aparece para quem trabalha com carga fechada, ou quando a venda já gravou esses preços.
  const fullLoadAvailable = priceTable?.hasFullLoad === true ||
    (items.length > 0 && items.every((item) => getItemData(item.productId)?.fullLoadPrice != null));
  const appliesFullLoad = isFullLoad && fullLoadAvailable;

  function getItemUnitPrice(productId: string) {
    const data = getItemData(productId);
    return data ? getUnitPrice(data, totalWeightKg, appliesFullLoad) : 0;
  }

  function getItemSubtotal(item: SaleItemDraft) {
    if (typeSale === "FREE_SAMPLE") return 0;
    return Math.round(getQuantity(item.quantity) * getItemUnitPrice(item.productId) * 100) / 100;
  }

  const fullLoadMissing = typeSale !== "FREE_SAMPLE" && !appliesFullLoad && items.some((item) => {
    const data = getItemData(item.productId);
    return data !== null && requiresFullLoad(data, totalWeightKg);
  });
  const fullLoadPriceMissing = appliesFullLoad &&
    items.some((item) => getItemData(item.productId)?.fullLoadPrice === null);
  const fullLoadError = fullLoadMissing
    ? `O pedido tem ${formatWeight(totalWeightKg)} e passa do teto das faixas de peso. Marque "Carga fechada".`
    : fullLoadPriceMissing
      ? 'Há produtos sem preço de carga fechada. Desmarque "Carga fechada".'
      : null;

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
    setError(null);
    if (!selectedProductId) {
      setError("Selecione um produto para adicioná-lo à venda.");
      return;
    }
    if (getQuantity(selectedQuantity) === 0) {
      setError("Informe uma quantidade inteira maior que zero.");
      return;
    }

    setItems((current) => [
      ...current,
      {
        key: `new-${nextItemKey.current++}`,
        productId: selectedProductId,
        quantity: selectedQuantity,
      },
    ]);
    setSelectedProductId("");
    setSelectedQuantity("1");
    clearItemErrors();
  }

  function updateItem(index: number, patch: Partial<Pick<SaleItemDraft, "quantity">>) {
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

    const parsedSaleDate = new Date(`${saleDate}T00:00:00`);
    if (!saleDate || Number.isNaN(parsedSaleDate.getTime())) {
      setError(`Informe uma data válida ${isOrder ? "para o pedido" : "para o faturamento"}.`);
      return;
    }
    if (isFutureDate(saleDate)) {
      setError(`A data ${dateName} não pode ser futura.`);
      return;
    }

    setStep("items");
  }

  function goToInstallments() {
    setError(null);
    setFieldErrors({});

    if (!customerId || !companyId || !sellerId) {
      setError("Selecione o cliente, a empresa e o vendedor para continuar.");
      setStep("sale");
      return;
    }

    const parsedSaleDate = new Date(`${saleDate}T00:00:00`);
    if (!saleDate || Number.isNaN(parsedSaleDate.getTime())) {
      setError(`Informe uma data válida ${isOrder ? "para o pedido" : "para o faturamento"}.`);
      setStep("sale");
      return;
    }
    if (isFutureDate(saleDate)) {
      setError(`A data ${dateName} não pode ser futura.`);
      setStep("sale");
      return;
    }

    if (items.length === 0) {
      setError(`Adicione pelo menos um produto ${isOrder ? "ao pedido" : "à venda"}.`);
      return;
    }
    if (items.some((item) => !item.productId || getQuantity(item.quantity) === 0)) {
      setError("Selecione um produto e informe uma quantidade inteira maior que zero em cada item.");
      return;
    }
    if (pricesLoading) {
      setError("Aguarde o carregamento da tabela de preços.");
      return;
    }
    if (items.some((item) => getItemData(item.productId) === null)) {
      setError("Há produtos sem preço ou peso cadastrado. Remova-os ou complete o cadastro.");
      return;
    }
    if (fullLoadError) {
      setError(fullLoadError);
      return;
    }

    setStep("installments");
  }

  function getPaymentValidationError() {
    if (typeSale !== "SALE") return null;

    if (installmentPaymentSelected) {
      const parsedInstallmentCount = Number(installmentCount);
      if (
        !Number.isInteger(parsedInstallmentCount) ||
        parsedInstallmentCount < 2 ||
        parsedInstallmentCount > 12
      ) {
        return "A quantidade de parcelas deve estar entre 2 e 12.";
      }
      if (
        !firstInstallmentDueDate ||
        Number.isNaN(new Date(`${firstInstallmentDueDate}T00:00:00`).getTime()) ||
        firstInstallmentDueDate < invoiceBillingDate
      ) {
        return `O vencimento da primeira parcela não pode ser anterior à data ${dateName}.`;
      }
      if (!Number.isInteger(Number(installmentIntervalDays)) || Number(installmentIntervalDays) < 1) {
        return "O intervalo entre parcelas deve ser de pelo menos um dia.";
      }
    } else if (
      !cashDueDate ||
      Number.isNaN(new Date(`${cashDueDate}T00:00:00`).getTime()) ||
      cashDueDate < invoiceBillingDate
    ) {
      return `O vencimento não pode ser anterior à data ${dateName}.`;
    }

    return null;
  }

  function goToInvoice() {
    setError(null);
    setFieldErrors({});
    const paymentError = getPaymentValidationError();
    if (paymentError) {
      setError(paymentError);
      return;
    }
    setStep("invoice");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === "sale") {
      goToItems();
      return;
    }
    if (step === "items") {
      goToInstallments();
      return;
    }
    if (step === "installments" && !isOrder) {
      goToInvoice();
      return;
    }

    setError(null);
    setFieldErrors({});

    const parsedInstallmentCount = Number(installmentCount);
    const parsedInstallmentIntervalDays = Number(installmentIntervalDays);
    const paymentError = getPaymentValidationError();
    if (paymentError) {
      setError(paymentError);
      setStep("installments");
      return;
    }
    if (
      !isOrder &&
      typeSale === "SALE" &&
      (!invoiceNumber.trim() || invoiceNumber.trim().length > 100)
    ) {
      setError("Informe um número de nota fiscal válido.");
      return;
    }

    if (!customerId || !companyId || !sellerId) {
      setError("Selecione o cliente, a empresa e o vendedor.");
      return;
    }

    const parsedSaleDate = new Date(`${saleDate}T00:00:00`);
    if (!saleDate || Number.isNaN(parsedSaleDate.getTime())) {
      setError(`Informe uma data válida ${isOrder ? "para o pedido" : "para o faturamento"}.`);
      setStep("sale");
      return;
    }
    if (isFutureDate(saleDate)) {
      setError(`A data ${dateName} não pode ser futura.`);
      setStep("sale");
      return;
    }

    if (items.length === 0) {
      setError(`Adicione pelo menos um produto ${isOrder ? "ao pedido" : "à venda"}.`);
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
      const saleInput: SaleInput = {
        customerId,
        companyId,
        sellerId,
        saleDate: parsedSaleDate.toISOString(),
        typeSale,
        isFullLoad: appliesFullLoad,
        isInstallmentPayment: installmentPaymentSelected && typeSale === "SALE",
        installmentCount: typeSale === "SALE" && installmentPaymentSelected
          ? parsedInstallmentCount
          : 1,
        firstInstallmentDueDate: typeSale === "SALE" && installmentPaymentSelected
          ? firstInstallmentDueDate
          : undefined,
        installmentIntervalDays: typeSale === "SALE" && installmentPaymentSelected
          ? parsedInstallmentIntervalDays
          : 0,
        cashDueDate: typeSale === "SALE" && !installmentPaymentSelected
          ? cashDueDate
          : undefined,
        invoiceNumber: typeSale === "SALE" ? invoiceNumber.trim() : undefined,
        billingDate: typeSale === "SALE" ? invoiceBillingDate : undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: getQuantity(item.quantity),
        })),
      };
      await onSubmit(saleInput);
    } catch (submitError: unknown) {
      if (submitError instanceof ApiError) {
        const validationErrors = submitError.validationErrors;
        const saleFields = ["CustomerId", "CompanyId", "SellerId", "SaleDate", "TypeSale"];
        const paymentFields = [
          "CashDueDate",
          "FirstInstallmentDueDate",
          "InstallmentCount",
          "InstallmentIntervalDays",
          "IsInstallmentPayment",
        ];
        const invoiceFields = ["InvoiceNumber"];
        const hasItemErrors = Object.keys(validationErrors)
          .some((key) => /^items(?:\[\d+\])?/i.test(key));
        const hasSaleErrors = saleFields.some((field) =>
          getFieldValidationErrors(validationErrors, field).length > 0,
        );
        const hasPaymentErrors = paymentFields.some((field) =>
          getFieldValidationErrors(validationErrors, field).length > 0,
        );
        const hasInvoiceErrors = invoiceFields.some((field) =>
          getFieldValidationErrors(validationErrors, field).length > 0,
        );
        if (
          hasItemErrors || hasSaleErrors || hasPaymentErrors || hasInvoiceErrors
        ) {
          setFieldErrors(validationErrors);
          if (hasSaleErrors) {
            setStep("sale");
          } else if (hasItemErrors) {
            setStep("items");
          } else if (hasPaymentErrors) {
            setStep("installments");
          } else {
            setStep("invoice");
          }
        } else {
          setError(submitError.message);
        }
      } else {
        setError(
          submitError instanceof Error
            ? submitError.message
            : `Não foi possível salvar ${isOrder ? "o pedido" : "a venda"}.`,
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

      <ol aria-label={`Etapas ${ofNoun}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <li aria-current={step === "sale" ? "step" : undefined} className={step === "sale" ? "font-semibold text-primary" : "text-muted"}>
          1. Dados {ofNoun}
        </li>
        <li aria-hidden="true" className="text-muted">/</li>
        <li aria-current={step === "items" ? "step" : undefined} className={step === "items" ? "font-semibold text-primary" : "text-muted"}>
          2. Itens
        </li>
        <li aria-hidden="true" className="text-muted">/</li>
        <li aria-current={step === "installments" ? "step" : undefined} className={step === "installments" ? "font-semibold text-primary" : "text-muted"}>
          3. Pagamento
        </li>
        {!isOrder && (
          <>
            <li aria-hidden="true" className="text-muted">/</li>
            <li aria-current={step === "invoice" ? "step" : undefined} className={step === "invoice" ? "font-semibold text-primary" : "text-muted"}>
              4. Faturamento
            </li>
          </>
        )}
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
            if (nextCompanyId !== companyId) {
              setItems([]);
              setSelectedProductId("");
              setSelectedQuantity("1");
            }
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
        <label htmlFor={dateFieldId} className="block text-sm font-medium">{isOrder ? "Data do pedido" : "Faturamento"}</label>
        <input
          id={dateFieldId}
          type="date"
          required
          max={maximumDate}
          value={saleDate}
          aria-invalid={dateErrors.length > 0}
          aria-describedby={dateErrors.length > 0 ? `${dateFieldId}-errors` : undefined}
          onChange={(event) => {
            setSaleDate(event.target.value);
            clearFieldError("SaleDate");
          }}
          disabled={saving}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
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
            const nextType = event.target.value === "FREE_SAMPLE" ? "FREE_SAMPLE" : "SALE";
            setTypeSale(nextType);
            if (nextType === "FREE_SAMPLE") setInstallmentPaymentSelected(false);
            clearFieldError("TypeSale");
          }}
          disabled={saving || hasPaidInstallments || Boolean(sale?.invoice)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary"
        >
          <option value="SALE">Venda</option>
          <option value="FREE_SAMPLE">Amostra grátis</option>
        </select>
        <FieldError id={`${typeFieldId}-errors`} messages={typeErrors} />
      </div>
      </>}

      {step === "items" && <>
      <section aria-label={`Itens ${ofNoun}`} className="space-y-3 border-t border-border pt-5">
        <h3 className="text-base font-semibold">Itens {ofNoun}</h3>

        {itemCollectionErrors.length > 0 && (
          <FieldError id="sale-items-errors" messages={itemCollectionErrors} />
        )}
        {!companyId && (
          <p className="text-sm text-muted">Selecione uma empresa antes de adicionar produtos.</p>
        )}
        {pricesLoading && <p role="status" className="text-sm text-muted">Carregando tabela de preços...</p>}
        {prices?.error && (
          <p role="alert" className="text-sm text-red-600">Erro ao carregar preços: {prices.error}</p>
        )}
        {companyId && !referencesLoading && companyProducts.length === 0 && (
          <p className="text-sm text-muted">Não há produtos cadastrados para esta empresa.</p>
        )}
        {prices && !prices.error && !priceTable && (
          <p className="text-sm text-muted">
            Esta empresa não possui tabela de preços.{" "}
            <Link href="/products/price-tables" className="text-primary underline">Cadastrar tabela</Link>.
          </p>
        )}
        {priceTable && unavailableCount > 0 && (
          <p className="text-sm text-muted">
            {unavailableCount} {unavailableCount === 1 ? "produto está" : "produtos estão"} sem preço ou peso cadastrado.
          </p>
        )}
        {companyId && availableProducts.length === 0 && items.length > 0 && unavailableCount === 0 && (
          <p className="text-sm text-muted">Todos os produtos desta empresa já foram adicionados.</p>
        )}

        <div className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_120px_auto] sm:items-end">
          <div className="space-y-1">
            <label htmlFor={newProductFieldId} className="block text-xs font-medium text-muted">
              Produto
            </label>
            <select
              id={newProductFieldId}
              value={selectedProductId}
              onChange={(event) => setSelectedProductId(event.target.value)}
              disabled={saving || referencesLoading || Boolean(referencesError) || availableProducts.length === 0}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
            >
              <option value="">
                {referencesLoading ? "Carregando produtos..." : "Selecione um produto"}
              </option>
              {[...availableByLine].map(([line, lineProducts]) => (
                <optgroup key={line} label={line}>
                  {lineProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.code} · {product.name} ({formatWeight(product.weightKg)})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={newQuantityFieldId} className="block text-xs font-medium text-muted">
              Quantidade
            </label>
            <input
              id={newQuantityFieldId}
              type="number"
              min="1"
              step="1"
              value={selectedQuantity}
              onChange={(event) => setSelectedQuantity(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
            />
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={saving || !companyId || referencesLoading || Boolean(referencesError) || availableProducts.length === 0}
            className="rounded-xl border border-border px-3 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            Adicionar
          </button>
        </div>

        {items.length === 0 ? (
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
            {sale && sale.items.length === 0
              ? "Esta venda antiga não possui itens registrados. Adicione produtos para salvá-la."
              : "Nenhum produto adicionado à venda."}
          </p>
        ) : (
          <ul aria-label="Produtos adicionados" className="max-h-64 space-y-2 overflow-y-auto pr-2">
            {items.map((item, index) => {
              const data = getItemData(item.productId);
              const productName = data?.productName ?? productById.get(item.productId)?.name;
              const productErrors = getIndexedFieldErrors(fieldErrors, index, "ProductId");
              const quantityErrors = getIndexedFieldErrors(fieldErrors, index, "Quantity");
              const subtotal = getItemSubtotal(item);

              return (
                <li
                  key={item.key}
                  className="grid grid-cols-[minmax(0,1fr)_88px_auto] items-center gap-2 rounded-xl border border-border p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {data ? `${data.productCode} · ` : ""}{productName ?? "Produto indisponível"}
                    </p>
                    <p className="text-xs text-muted">
                      {data ? (
                        <>
                          Unitário {currencyFormatter.format(getItemUnitPrice(item.productId))}
                          {" · "}{getAppliedTierLabel(data, totalWeightKg, appliesFullLoad)}
                          {" · "}{formatWeight(getQuantity(item.quantity) * data.unitWeightKg)}
                          {" · "}Subtotal {currencyFormatter.format(subtotal)}
                        </>
                      ) : pricesLoading ? "Carregando preço..." : "Sem preço ou peso cadastrado"}
                    </p>
                    <FieldError
                      id={`sale-product-${item.key}-errors`}
                      messages={productErrors}
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor={`sale-quantity-${item.key}`} className="sr-only">
                      Quantidade de {productName ?? "produto"}
                    </label>
                    <input
                      id={`sale-quantity-${item.key}`}
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={item.quantity}
                      aria-label={`Quantidade de ${productName ?? "produto"}`}
                      aria-invalid={quantityErrors.length > 0}
                      aria-describedby={quantityErrors.length > 0 ? `sale-quantity-${item.key}-errors` : undefined}
                      onChange={(event) => updateItem(index, { quantity: event.target.value })}
                      disabled={saving}
                      className="w-full rounded-xl border border-border bg-surface px-2 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
                    />
                    <FieldError
                      id={`sale-quantity-${item.key}-errors`}
                      messages={quantityErrors}
                    />
                  </div>

                  <button
                    type="button"
                    aria-label={`Remover ${productName ?? "produto"}`}
                    title="Remover produto"
                    onClick={() => removeItem(index)}
                    disabled={saving}
                    className="rounded-xl px-2 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Remover
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {typeSale === "FREE_SAMPLE" && items.length > 0 && (
          <p className="text-xs text-muted">
            O preço unitário é apenas referência; amostras grátis não têm cobrança nem comissão.
          </p>
        )}

        {fullLoadAvailable && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isFullLoad}
              onChange={(event) => setIsFullLoad(event.target.checked)}
              disabled={saving}
              className="size-4 accent-primary"
            />
            Carga fechada
          </label>
        )}
        {fullLoadError && <p role="alert" className="text-sm text-red-600">{fullLoadError}</p>}

        <div className="space-y-2 rounded-xl bg-surface-muted p-4 text-sm">
          <div className="flex justify-between gap-4 text-muted">
            <span>Peso total do pedido</span>
            <span>{formatWeight(totalWeightKg)}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Total {ofNoun}</span>
            <strong>{currencyFormatter.format(amount)}</strong>
          </div>
          <div className="flex justify-between gap-4 text-muted">
            <span>Comissão estimada</span>
            <span>{currencyFormatter.format(commission)}</span>
          </div>
          <p className="text-xs text-muted">
            {isOrder
              ? "Valores estimados pela tabela atual; os preços definitivos são os do faturamento."
              : "Total e comissão são recalculados e confirmados pelo servidor."}
          </p>
        </div>
      </section>
      </>}

      {step === "installments" && (
        <section aria-label={`Pagamento ${ofNoun}`} className="space-y-4">
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
            Total {ofNoun}: {currencyFormatter.format(amount)}. Escolha como o cliente realizará o pagamento.
          </p>

          {typeSale === "FREE_SAMPLE" ? (
            <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
              Amostras grátis não podem ser parceladas. Clique em Próximo para continuar.
            </p>
          ) : (
            <>
              {hasPaidInstallments && (
                <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                  Esta venda possui parcelas pagas; a forma de pagamento e o plano não podem ser alterados.
                </p>
              )}
              <div role="group" aria-label="Forma de pagamento" className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={!installmentPaymentSelected}
                  onClick={() => setInstallmentPaymentSelected(false)}
                  disabled={saving || hasPaidInstallments}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-50 ${
                    !installmentPaymentSelected
                      ? "border-primary bg-primary text-white"
                      : "border-border hover:bg-surface-muted"
                  }`}
                >
                  À vista
                </button>
                <button
                  type="button"
                  aria-pressed={installmentPaymentSelected}
                  onClick={() => setInstallmentPaymentSelected(true)}
                  disabled={saving || hasPaidInstallments}
                  className={`rounded-xl border px-4 py-3 text-sm font-medium disabled:opacity-50 ${
                    installmentPaymentSelected
                      ? "border-primary bg-primary text-white"
                      : "border-border hover:bg-surface-muted"
                  }`}
                >
                  Parcelado
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <label htmlFor={installmentCountFieldId} className="block text-sm font-medium sm:min-h-10">
                    Quantidade de parcelas
                  </label>
                  <input
                    id={installmentCountFieldId}
                    type="number"
                    min="1"
                    max="12"
                    step="1"
                    value={installmentPaymentSelected ? installmentCount : "1"}
                    onChange={(event) => setInstallmentCount(event.target.value)}
                    disabled={saving || !installmentPaymentSelected || hasPaidInstallments}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor={firstInstallmentDateFieldId} className="block text-sm font-medium sm:min-h-10">
                    {installmentPaymentSelected
                      ? "Vencimento da primeira parcela"
                      : "Vencimento"}
                  </label>
                  {installmentPaymentSelected ? (
                    <input
                      id={firstInstallmentDateFieldId}
                      type="date"
                      required
                      min={invoiceBillingDate}
                      value={firstInstallmentDueDate}
                      onChange={(event) => setFirstInstallmentDueDate(event.target.value)}
                      disabled={saving || hasPaidInstallments}
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  ) : (
                    <input
                      id={firstInstallmentDateFieldId}
                      type="date"
                      required
                      min={invoiceBillingDate}
                      value={cashDueDate}
                      onChange={(event) => setCashDueDate(event.target.value)}
                      disabled={saving || hasPaidInstallments}
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor={installmentIntervalFieldId} className="block text-sm font-medium sm:min-h-10">
                    Intervalo entre parcelas (dias)
                  </label>
                  <input
                    id={installmentIntervalFieldId}
                    type="number"
                    min="1"
                    step="1"
                    value={installmentIntervalDays}
                    onChange={(event) => setInstallmentIntervalDays(event.target.value)}
                    disabled={saving || !installmentPaymentSelected || hasPaidInstallments}
                    className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <p className="text-xs text-muted sm:col-span-3">
                  {installmentPaymentSelected
                    ? "O primeiro vencimento é na data selecionada, independentemente do faturamento. Os demais seguem o intervalo informado; a diferença de centavos fica na última parcela."
                    : "O vencimento à vista é na data selecionada, independentemente do faturamento."}
                </p>
              </div>
            </>
          )}
        </section>
      )}

      {step === "invoice" && (
        <section aria-label="Faturamento da venda" className="space-y-4">
          {typeSale === "FREE_SAMPLE" ? (
            <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
              Amostra grátis não gera faturamento nem parcelas. Clique em {submitLabel} para finalizar.
            </p>
          ) : (
            <>
              {sale?.invoice && (
                <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                  Esta nota fiscal já foi registrada. O número e a data não podem ser alterados.
                </p>
              )}
              <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                Faturamento: {getDateLabel(invoiceBillingDate)}
              </p>
              <div className="space-y-2">
                <label htmlFor={invoiceNumberFieldId} className="block text-sm font-medium">
                  Número da nota fiscal
                </label>
                <input
                  id={invoiceNumberFieldId}
                  type="text"
                  required
                  maxLength={100}
                  value={invoiceNumber}
                  aria-invalid={invoiceNumberErrors.length > 0}
                  aria-describedby={invoiceNumberErrors.length > 0 ? `${invoiceNumberFieldId}-errors` : undefined}
                  onChange={(event) => {
                    setInvoiceNumber(event.target.value);
                    clearFieldError("InvoiceNumber");
                  }}
                  disabled={saving || Boolean(sale?.invoice)}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-primary disabled:opacity-50"
                />
                <FieldError id={`${invoiceNumberFieldId}-errors`} messages={invoiceNumberErrors} />
              </div>
            </>
          )}
        </section>
      )}

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
        >
          Cancelar
        </button>
        {step !== "sale" && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setError(null);
              setStep(
                step === "invoice"
                  ? "installments"
                  : step === "installments"
                    ? "items"
                    : "sale",
              );
            }}
            disabled={saving}
            className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
          >
            Voltar
          </button>
        )}
        {step === "sale" ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              goToItems();
            }}
            disabled={saving || referencesLoading || Boolean(referencesError)}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            Próximo
          </button>
        ) : step === "items" ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              goToInstallments();
            }}
            disabled={saving || referencesLoading || Boolean(referencesError)}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            Próximo
          </button>
        ) : step === "installments" && !isOrder ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              goToInvoice();
            }}
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            Próximo
          </button>
        ) : (
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Salvando..." : submitLabel}
          </button>
        )}
      </div>
    </form>
  );
}
