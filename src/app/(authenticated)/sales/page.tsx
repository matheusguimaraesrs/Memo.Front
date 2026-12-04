"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import DataTable from "@/src/components/ui/DataTable";
import MonthFilter from "@/src/components/ui/MonthFilter";
import DeleteButton from "@/src/components/ui/DeleteButton";
import Modal from "@/src/components/ui/Modal";
import Pagination from "@/src/components/ui/Pagination";
import UpdateButton from "@/src/components/ui/UpdateButton";
import { useMonthFilter } from "@/src/hooks/useMonthFilter";
import { companiesService } from "@/src/services/companies";
import { customersService } from "@/src/services/customers";
import { installmentsService } from "@/src/services/installments";
import { productsService } from "@/src/services/products";
import { saleItemsService } from "@/src/services/saleItems";
import { salesService } from "@/src/services/sales";
import { sellersService } from "@/src/services/sellers";
import type { Company } from "@/src/types/company";
import type { Customer } from "@/src/types/customer";
import type { Installment } from "@/src/types/installment";
import type { PagedResponse } from "@/src/types/pagination";
import type { Product } from "@/src/types/product";
import type { Sale, SaleInput, SalePagedResponse } from "@/src/types/sale";
import type { SaleItem } from "@/src/types/saleItem";
import type { Seller } from "@/src/types/seller";
import { getBusinessToday } from "@/src/utils/dates";
import { formatWeight } from "@/src/utils/pricing";
import OpenSaleFromUrl from "./OpenSaleFromUrl";
import SaleForm from "./SaleForm";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const LOOKUP_PAGE_SIZE = 100;
const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

type SaleForEditing = Sale & { items: SaleItem[]; installments: Installment[] };

async function loadAllItems<T>(
  getAll: (page: number, pageSize: number) => Promise<PagedResponse<T>>,
): Promise<T[]> {
  const firstPage = await getAll(1, LOOKUP_PAGE_SIZE);
  if (firstPage.totalPages <= 1) return firstPage.items;

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      getAll(index + 2, LOOKUP_PAGE_SIZE),
    ),
  );
  return [...firstPage.items, ...remainingPages.flatMap(({ items }) => items)];
}

function getSaleTypeLabel(type: Sale["typeSale"]) {
  return type === "FREE_SAMPLE" ? "Amostra grátis" : "Venda";
}

function getSaleDateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Data inválida" : date.toLocaleDateString("pt-BR");
}

function getInstallmentDateLabel(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "Data inválida" : date.toLocaleDateString("pt-BR");
}

function getSaleDueDateLabel(sale: Sale) {
  const dueDate = sale.cashDueDate ?? sale.firstInstallmentDueDate;
  return dueDate ? getInstallmentDateLabel(dueDate) : "—";
}

function areAllInstallmentsPaid(installments: Installment[]) {
  return installments.length > 0 && installments.every((installment) => installment.isPaid);
}

function areInstallmentsPartiallyPaid(installments: Installment[]) {
  return installments.some((installment) => installment.isPaid) &&
    installments.some((installment) => !installment.isPaid);
}

function isInstallmentOverdue(installment: Installment) {
  return !installment.isPaid && installment.dueDate < getBusinessToday();
}

function areInstallmentsOverdue(installments: Installment[]) {
  return installments.some(isInstallmentOverdue);
}

export default function SalesPage() {
  const period = useMonthFilter();
  const { range } = period;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SaleForEditing | null>(null);
  const [loadingSaleId, setLoadingSaleId] = useState<string | null>(null);
  const [editLoadError, setEditLoadError] = useState<string | null>(null);
  const editRequestId = useRef(0);
  const [viewingSale, setViewingSale] = useState<Sale | null>(null);
  const [viewingItems, setViewingItems] = useState<SaleItem[] | null>(null);
  const [viewingInstallments, setViewingInstallments] = useState<Installment[] | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [installmentActionError, setInstallmentActionError] = useState<string | null>(null);
  const [installmentActionId, setInstallmentActionId] = useState<string | null>(null);
  const detailsRequestId = useRef(0);
  const [cancellingSale, setCancellingSale] = useState<Sale | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [deletingSale, setDeletingSale] = useState<Sale | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [result, setResult] = useState<SalePagedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [referencesLoading, setReferencesLoading] = useState(true);
  const [referencesError, setReferencesError] = useState<string | null>(null);

  function updateSalePaymentStatus(saleId: string, installments: Installment[]) {
    const isOverdue = areInstallmentsOverdue(installments);
    const isPartiallyPaid = areInstallmentsPartiallyPaid(installments);
    const isPaid = areAllInstallmentsPaid(installments);
    setResult((current) => current ? {
      ...current,
      items: current.items.map((sale) => sale.id === saleId
        ? { ...sale, isOverdue, isPartiallyPaid, isPaid }
        : sale),
    } : current);
  }

  useEffect(() => {
    if (!range) return;
    const selected = range;
    let cancelled = false;

    async function loadSales() {
      setLoading(true);
      setError(null);
      try {
        const response = await salesService.getAll(page, pageSize, selected);
        // A última linha da página pode ter saído do período.
        if (!cancelled && response.items.length === 0 && page > 1) {
          setPage(page - 1);
          return;
        }
        if (!cancelled) setResult(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar vendas.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSales();
    return () => { cancelled = true; };
  }, [page, pageSize, range, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadReferences() {
      setReferencesLoading(true);
      setReferencesError(null);
      try {
        const [customerItems, companyItems, sellerItems, productItems] = await Promise.all([
          loadAllItems((currentPage, currentPageSize) =>
            customersService.getAll(currentPage, currentPageSize),
          ),
          loadAllItems((currentPage, currentPageSize) =>
            companiesService.getAll(currentPage, currentPageSize),
          ),
          loadAllItems((currentPage, currentPageSize) =>
            sellersService.getAll(currentPage, currentPageSize),
          ),
          loadAllItems((currentPage, currentPageSize) =>
            productsService.getAll(currentPage, currentPageSize),
          ),
        ]);
        if (!cancelled) {
          setCustomers(customerItems);
          setCompanies(companyItems);
          setSellers(sellerItems);
          setProducts(productItems);
        }
      } catch (loadError: unknown) {
        if (!cancelled) {
          setReferencesError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar os cadastros relacionados.",
          );
        }
      } finally {
        if (!cancelled) setReferencesLoading(false);
      }
    }

    void loadReferences();
    return () => { cancelled = true; };
  }, []);

  async function handleCreateSale(data: SaleInput) {
    await salesService.create(data);
    setCreateModalOpen(false);
    setPage(1);
    setRefreshKey((key) => key + 1);
  }

  async function handleUpdateSale(data: SaleInput) {
    if (!editingSale) return;
    await salesService.update(editingSale.id, data);
    setEditingSale(null);
    setRefreshKey((key) => key + 1);
  }

  async function openEditSale(sale: Sale) {
    const requestId = ++editRequestId.current;
    setLoadingSaleId(sale.id);
    setEditLoadError(null);
    try {
      const [items, installments] = await Promise.all([
        saleItemsService.getBySaleId(sale.id),
        installmentsService.getBySaleId(sale.id),
      ]);
      if (requestId === editRequestId.current) {
        setEditingSale({ ...sale, items, installments });
      }
    } catch (loadError: unknown) {
      if (requestId === editRequestId.current) {
        setEditLoadError(
          loadError instanceof Error ? loadError.message : "Não foi possível carregar os dados da venda.",
        );
      }
    } finally {
      if (requestId === editRequestId.current) setLoadingSaleId(null);
    }
  }

  async function openSaleDetails(sale: Sale) {
    const requestId = ++detailsRequestId.current;
    setViewingSale(sale);
    setViewingItems(null);
    setViewingInstallments(null);
    setDetailsError(null);
    setInstallmentActionError(null);
    setDetailsLoading(true);
    try {
      const [items, installments] = await Promise.all([
        saleItemsService.getBySaleId(sale.id),
        installmentsService.getBySaleId(sale.id),
      ]);
      if (requestId === detailsRequestId.current) {
        setViewingItems(items);
        setViewingInstallments(installments);
        updateSalePaymentStatus(sale.id, installments);
      }
    } catch (loadError: unknown) {
      if (requestId === detailsRequestId.current) {
        setDetailsError(
          loadError instanceof Error ? loadError.message : "Não foi possível carregar os itens da venda.",
        );
      }
    } finally {
      if (requestId === detailsRequestId.current) setDetailsLoading(false);
    }
  }

  function closeSaleDetails() {
    detailsRequestId.current += 1;
    setViewingSale(null);
    setViewingItems(null);
    setViewingInstallments(null);
    setDetailsLoading(false);
    setDetailsError(null);
    setInstallmentActionError(null);
    setInstallmentActionId(null);
  }

  async function setInstallmentPaid(installment: Installment, isPaid: boolean) {
    const requestId = detailsRequestId.current;
    setInstallmentActionId(installment.id);
    setInstallmentActionError(null);
    try {
      const updatedInstallment = isPaid
        ? await installmentsService.markAsPaid(installment.id)
        : await installmentsService.markAsUnpaid(installment.id);
      if (requestId === detailsRequestId.current) {
        const updatedInstallments = viewingInstallments?.map((item) =>
          item.id === updatedInstallment.id ? updatedInstallment : item,
        ) ?? null;
        setViewingInstallments(updatedInstallments);
        if (updatedInstallments) {
          updateSalePaymentStatus(updatedInstallment.saleId, updatedInstallments);
        }
      }
    } catch (actionError: unknown) {
      if (requestId === detailsRequestId.current) {
        setInstallmentActionError(
          actionError instanceof Error
            ? actionError.message
            : isPaid
              ? "Não foi possível registrar o pagamento."
              : "Não foi possível desmarcar o pagamento.",
        );
      }
    } finally {
      if (requestId === detailsRequestId.current) setInstallmentActionId(null);
    }
  }

  function closeEditSale() {
    editRequestId.current += 1;
    setLoadingSaleId(null);
    setEditingSale(null);
  }

  async function handleDeleteSale() {
    if (!deletingSale) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await salesService.delete(deletingSale.id);
      setDeletingSale(null);
      if (result?.items.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (deleteError: unknown) {
      setDeleteError(
        deleteError instanceof Error ? deleteError.message : "Não foi possível excluir a venda.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function openCancelConfirmation(sale: Sale) {
    setCancelError(null);
    setCancellingSale(sale);
  }

  async function handleCancelSale() {
    if (!cancellingSale) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await salesService.cancel(cancellingSale.id);
      setCancellingSale(null);
      setRefreshKey((key) => key + 1);
    } catch (requestError: unknown) {
      setCancelError(requestError instanceof Error ? requestError.message : "Não foi possível cancelar a venda.");
    } finally {
      setCancelling(false);
    }
  }

  function openDeleteConfirmation(sale: Sale) {
    setDeleteError(null);
    setDeletingSale(sale);
  }

  const customerNames = new Map(customers.map(({ id, name }) => [id, name]));
  const companyNames = new Map(companies.map(({ id, name }) => [id, name]));
  const sellerNames = new Map(sellers.map(({ id, name }) => [id, name]));
  const viewingCashDueDate =
    viewingInstallments?.find(({ installmentNumber }) => installmentNumber === 1)?.dueDate ??
    viewingSale?.cashDueDate ??
    viewingSale?.invoice?.billingDate ??
    null;

  return (
    <section aria-label="Vendas" className="mx-auto w-full max-w-7xl">
      <Suspense fallback={null}>
        <OpenSaleFromUrl onOpen={(sale) => void openSaleDetails(sale)} />
      </Suspense>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <CreateButton onClick={() => setCreateModalOpen(true)}>Nova venda</CreateButton>
        <MonthFilter
          selected={period.selected}
          onChange={(next) => { period.select(next); setPage(1); }}
          loadYears={salesService.getYears}
          refreshKey={refreshKey}
        />
      </div>

      {loading && <p role="status">Carregando vendas...</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar vendas: {error}</p>}
      {loadingSaleId && <p role="status">Carregando itens da venda...</p>}
      {editLoadError && <p role="alert" className="text-red-600">{editLoadError}</p>}
      {!loading && !error && result?.items.length === 0 && <p>Nenhuma venda neste mês.</p>}

      {!loading && !error && result && result.items.length > 0 && (
        <DataTable>
            <thead className="border-b border-border bg-surface-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Faturamento</th>
                <th scope="col" className="px-4 py-3">Vencimento</th>
                <th scope="col" className="px-4 py-3">NF</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Cliente</th>
                <th scope="col" className="px-4 py-3">Empresa</th>
                <th scope="col" className="px-4 py-3">Vendedor</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3 text-right">Valor</th>
                <th scope="col" className="px-4 py-3 text-right">Comissão</th>
                <th scope="col" className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((sale) => (
                <tr
                  key={sale.id}
                  tabIndex={0}
                  aria-label={`Abrir detalhes da venda de ${customerNames.get(sale.customerId) ?? "cliente"}`}
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest("button, a, input, select, textarea")
                    ) {
                      return;
                    }
                    void openSaleDetails(sale);
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      (event.key === "Enter" || event.key === " ")
                    ) {
                      event.preventDefault();
                      void openSaleDetails(sale);
                    }
                  }}
                  className="cursor-pointer border-b border-border last:border-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <td className="whitespace-nowrap px-4 py-3">{getSaleDateLabel(sale.saleDate)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{sale.isCancelled ? "—" : getSaleDueDateLabel(sale)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {sale.invoice?.invoiceNumber ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {sale.isCancelled ? (
                      <span className="inline-flex rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted">
                        Cancelada
                      </span>
                    ) : sale.invoice ? (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          sale.isPaid
                            ? "bg-emerald-500/10 text-emerald-500"
                            : sale.isOverdue
                              ? "bg-red-500/10 text-red-500"
                              : sale.isPartiallyPaid
                                ? "bg-amber-500/10 text-amber-500"
                                : "bg-blue-500/10 text-blue-500"
                        }`}
                      >
                        {sale.isPaid
                          ? "Pago"
                          : sale.isOverdue
                            ? "Não paga"
                            : sale.isPartiallyPaid
                              ? "Parcialmente paga"
                              : "Faturado"}
                      </span>
                    ) : (
                      <span className="text-muted">
                        {sale.typeSale === "FREE_SAMPLE" ? "Não aplicável" : "Não faturada"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{customerNames.get(sale.customerId) ?? "Cliente não disponível"}</td>
                  <td className="px-4 py-3">{companyNames.get(sale.companyId) ?? "Empresa não disponível"}</td>
                  <td className="px-4 py-3">{sellerNames.get(sale.sellerId) ?? "Vendedor não disponível"}</td>
                  <td className="px-4 py-3">{getSaleTypeLabel(sale.typeSale)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{currencyFormatter.format(sale.amount)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{currencyFormatter.format(sale.commission)}</td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      {!sale.isCancelled && !sale.isPaid && !sale.isPartiallyPaid && (
                        <button
                          type="button"
                          aria-label={`Cancelar venda de ${customerNames.get(sale.customerId) ?? "cliente"}`}
                          onClick={() => openCancelConfirmation(sale)}
                          className="rounded-lg px-2 py-1.5 text-xs text-red-600 hover:bg-surface-muted"
                        >
                          Cancelar
                        </button>
                      )}
                      {!sale.isCancelled && (
                        <UpdateButton
                          label={`Alterar venda de ${customerNames.get(sale.customerId) ?? "cliente"}`}
                          onClick={() => void openEditSale(sale)}
                          disabled={loadingSaleId !== null}
                        />
                      )}
                      <DeleteButton
                        label={`Excluir venda de ${customerNames.get(sale.customerId) ?? "cliente"}`}
                        onClick={() => openDeleteConfirmation(sale)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
        </DataTable>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        {!loading && !error && result && (
          <Pagination
            label="Paginação de vendas"
            page={result.page}
            totalPages={result.totalPages}
            onChange={setPage}
          />
        )}

        <div className="ml-auto flex items-center justify-end gap-2">
          <label htmlFor="sale-page-size" className="text-sm text-muted">Itens por página</label>
          <select
            id="sale-page-size"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {PAGE_SIZE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>

      <Modal open={createModalOpen} title="Nova venda" onClose={() => setCreateModalOpen(false)}>
        {createModalOpen && (
          <SaleForm
            key="create"
            customers={customers}
            companies={companies}
            sellers={sellers}
            products={products}
            referencesLoading={referencesLoading}
            referencesError={referencesError}
            onSubmit={handleCreateSale}
            onCancel={() => setCreateModalOpen(false)}
          />
        )}
      </Modal>
      <Modal open={editingSale !== null} title="Alterar venda" onClose={closeEditSale}>
        {editingSale && (
          <SaleForm
            key={editingSale.id}
            sale={editingSale}
            customers={customers}
            companies={companies}
            sellers={sellers}
            products={products}
            referencesLoading={referencesLoading}
            referencesError={referencesError}
            onSubmit={handleUpdateSale}
            onCancel={closeEditSale}
          />
        )}
      </Modal>
      <Modal
        open={viewingSale !== null}
        title="Detalhes da venda"
        onClose={closeSaleDetails}
      >
        {viewingSale && (
          <div className="space-y-5">
            {detailsLoading && <p role="status">Carregando detalhes da venda...</p>}
            {detailsError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível carregar os detalhes da venda: {detailsError}
              </p>
            )}

            {viewingSale.isCancelled && (
              <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm font-medium">
                Venda cancelada. As parcelas foram anuladas e ela não entra nos totais.
              </p>
            )}

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Faturamento</dt>
                <dd>{getSaleDateLabel(viewingSale.saleDate)}</dd>
              </div>
              <div>
                <dt className="text-muted">Tipo</dt>
                <dd>{getSaleTypeLabel(viewingSale.typeSale)}</dd>
              </div>
              <div>
                <dt className="text-muted">Cliente</dt>
                <dd>{customerNames.get(viewingSale.customerId) ?? "Cliente não disponível"}</dd>
              </div>
              <div>
                <dt className="text-muted">Empresa</dt>
                <dd>{companyNames.get(viewingSale.companyId) ?? "Empresa não disponível"}</dd>
              </div>
              <div>
                <dt className="text-muted">Vendedor</dt>
                <dd>{sellerNames.get(viewingSale.sellerId) ?? "Vendedor não disponível"}</dd>
              </div>
              <div>
                <dt className="text-muted">Peso total</dt>
                <dd>
                  {formatWeight(viewingSale.totalWeightKg)}
                  {viewingSale.isFullLoad ? " · Carga fechada" : ""}
                </dd>
              </div>
            </dl>

            <section className="space-y-3 border-t border-border pt-4">
              <h3 className="font-semibold">Faturamento</h3>
              {viewingSale.invoice ? (
                <dl className="grid gap-3 rounded-xl bg-surface-muted p-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted">Nota fiscal</dt>
                    <dd>{viewingSale.invoice.invoiceNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Faturamento</dt>
                    <dd>{getInstallmentDateLabel(viewingSale.invoice.billingDate)}</dd>
                  </div>
                </dl>
              ) : viewingSale.typeSale === "FREE_SAMPLE" ? (
                <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                  Amostra grátis não gera faturamento nem parcelas.
                </p>
              ) : viewingSale.isCancelled ? (
                <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                  A venda foi cancelada sem faturamento.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                    Faturamento ainda não registrado. Abra a alteração da venda para informar a nota fiscal.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const saleToEdit = viewingSale;
                      closeSaleDetails();
                      void openEditSale(saleToEdit);
                    }}
                    className="rounded-xl border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
                  >
                    Alterar venda
                  </button>
                </div>
              )}
              {viewingSale.typeSale === "SALE" && !viewingSale.isCancelled && (
                <p className="text-xs text-muted">
                  {viewingSale.installmentCount === 1
                    ? viewingCashDueDate
                    ? `Pagamento à vista; vencimento em ${getInstallmentDateLabel(viewingCashDueDate)}.`
                    : "Pagamento à vista; defina o vencimento ao editar a venda."
                    : `${viewingSale.installmentCount} parcelas; primeiro vencimento em ${viewingSale.firstInstallmentDueDate
                      ? getInstallmentDateLabel(viewingSale.firstInstallmentDueDate)
                      : "data não definida"} e intervalo de ${viewingSale.installmentIntervalDays} dias.`}
                </p>
              )}
            </section>

            {!detailsLoading && !detailsError && viewingItems?.length === 0 && (
              <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                Esta venda não possui itens registrados.
              </p>
            )}
            {!detailsLoading && !detailsError && viewingItems && viewingItems.length > 0 && (
              <div className="max-h-64 space-y-2 overflow-y-auto pr-2">
                <h3 className="font-semibold">Itens da venda</h3>
                {viewingItems.map((item) => {
                  const itemSubtotal = viewingSale.typeSale === "FREE_SAMPLE"
                    ? 0
                    : item.quantity * item.unitPrice;

                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 rounded-xl border border-border p-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {item.productCode} · {item.productName}
                        </p>
                        <p className="text-xs text-muted">
                          {item.quantity} × {currencyFormatter.format(item.unitPrice)}
                          {item.unitWeightKg > 0 && ` · ${formatWeight(item.quantity * item.unitWeightKg)}`}
                        </p>
                      </div>
                      <strong className="whitespace-nowrap">
                        {currencyFormatter.format(itemSubtotal)}
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}

            {!detailsLoading && !detailsError && !viewingSale.isCancelled && viewingInstallments && (
              <section className="space-y-3 border-t border-border pt-4">
                <h3 className="font-semibold">Parcelas</h3>
                {installmentActionError && (
                  <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                    {installmentActionError}
                  </p>
                )}
                {viewingInstallments.length === 0 ? (
                  <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted">
                    {viewingSale.invoice
                      ? "essa venda não possui parcelas"
                      : "As parcelas serão geradas após o faturamento."}
                  </p>
                ) : (
                  <>
                    <ul className="max-h-64 space-y-2 overflow-y-auto pr-2">
                      {[...viewingInstallments]
                        .sort((left, right) => left.installmentNumber - right.installmentNumber)
                        .map((installment) => (
                          <li
                            key={installment.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                          >
                            <div>
                              <p className="font-medium">
                                Parcela {installment.installmentNumber}
                                {" · "}
                                {currencyFormatter.format(installment.installmentValue)}
                              </p>
                              <p className="text-xs text-muted">
                                Vencimento: {getInstallmentDateLabel(installment.dueDate)}
                                {installment.isPaid && installment.paidAt ? (
                                  ` · Paga em ${new Date(installment.paidAt).toLocaleDateString("pt-BR")}`
                                ) : isInstallmentOverdue(installment) ? (
                                  <>
                                    {" · "}
                                    <span className="font-medium text-red-500">Em atraso</span>
                                  </>
                                ) : (
                                  " · Em aberto"
                                )}
                              </p>
                            </div>
                            {installment.isPaid ? (
                              <button
                                type="button"
                                onClick={() => void setInstallmentPaid(installment, false)}
                                disabled={installmentActionId !== null}
                                className="rounded-xl border border-red-300 px-3 py-2 text-xs text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40 disabled:opacity-50"
                              >
                                {installmentActionId === installment.id ? "Desmarcando..." : "Desmarcar"}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void setInstallmentPaid(installment, true)}
                                disabled={installmentActionId !== null}
                                className="rounded-xl border border-border px-3 py-2 text-xs hover:bg-surface-muted disabled:opacity-50"
                              >
                                {installmentActionId === installment.id ? "Salvando..." : "Pagar"}
                              </button>
                            )}
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </section>
            )}

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <span>Total da venda</span>
                <strong>{currencyFormatter.format(viewingSale.amount)}</strong>
              </div>
              <div className="flex justify-between gap-4 text-muted">
                <span>Comissão</span>
                <span>{currencyFormatter.format(viewingSale.commission)}</span>
              </div>
            </div>

            {!viewingSale.isCancelled && !detailsLoading && !detailsError && viewingInstallments && (
              <div className="flex justify-end border-t border-border pt-4">
                {viewingInstallments.some((installment) => installment.isPaid) ? (
                  <p className="text-xs text-muted">Para cancelar a venda, desmarque antes as parcelas pagas.</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const saleToCancel = viewingSale;
                      closeSaleDetails();
                      openCancelConfirmation(saleToCancel);
                    }}
                    className="rounded-xl px-4 py-2 text-sm text-red-600 hover:bg-surface-muted"
                  >
                    Cancelar venda
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
      <Modal
        open={cancellingSale !== null}
        title="Cancelar venda"
        onClose={() => { if (!cancelling) setCancellingSale(null); }}
      >
        {cancellingSale && (
          <div className="space-y-5">
            <p>
              Deseja realmente cancelar a venda de{" "}
              <strong>{customerNames.get(cancellingSale.customerId) ?? "cliente"}</strong>
              {" "}de {getSaleDateLabel(cancellingSale.saleDate)}?
            </p>
            <p className="text-sm text-muted">
              As parcelas serão anuladas e, se a venda veio de um pedido, ele também ficará cancelado.
              Essa ação não pode ser desfeita.
            </p>
            {cancelError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{cancelError}</p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setCancellingSale(null)}
                disabled={cancelling}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => void handleCancelSale()}
                disabled={cancelling}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? "Cancelando..." : "Cancelar venda"}
              </button>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={deletingSale !== null}
        title="Excluir venda"
        onClose={() => { if (!deleting) setDeletingSale(null); }}
      >
        {deletingSale && (
          <div className="space-y-5">
            <p>
              Deseja realmente apagar a venda de{" "}
              <strong>{customerNames.get(deletingSale.customerId) ?? "cliente"}</strong>
              {" "}de {getSaleDateLabel(deletingSale.saleDate)}?
            </p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível excluir a venda: {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDeletingSale(null)}
                disabled={deleting}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteSale()}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Excluindo..." : "Excluir"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
