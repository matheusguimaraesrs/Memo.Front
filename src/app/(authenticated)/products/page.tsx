"use client";

import { useEffect, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import DataTable from "@/src/components/ui/DataTable";
import DeleteButton from "@/src/components/ui/DeleteButton";
import Modal from "@/src/components/ui/Modal";
import Pagination from "@/src/components/ui/Pagination";
import UpdateButton from "@/src/components/ui/UpdateButton";
import { companiesService } from "@/src/services/companies";
import { productsService } from "@/src/services/products";
import type { Company } from "@/src/types/company";
import type { Product, ProductInput, ProductPagedResponse } from "@/src/types/product";
import { formatWeight } from "@/src/utils/pricing";
import ProductForm from "./ProductForm";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
const SEARCH_DELAY_MS = 300;

export default function ProductsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("");
  const [lineFilter, setLineFilter] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [linesError, setLinesError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [result, setResult] = useState<ProductPagedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [companiesError, setCompaniesError] = useState<string | null>(null);

  useEffect(() => {
    const nextSearch = searchInput.trim();
    if (nextSearch === search) return;

    const timer = setTimeout(() => {
      setSearch(nextSearch);
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError(null);
      try {
        const response = await productsService.getAll(page, pageSize, {
          search,
          companyId: companyFilter,
          line: lineFilter,
        });
        if (!cancelled) setResult(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar produtos.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadProducts();
    return () => { cancelled = true; };
  }, [page, pageSize, search, companyFilter, lineFilter, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadLines() {
      try {
        const response = await productsService.getLines(companyFilter);
        if (cancelled) return;
        setLines(response);
        setLinesError(null);
        // A linha escolhida pode deixar de existir ao trocar a empresa ou alterar produtos.
        setLineFilter((current) => (response.includes(current) ? current : ""));
      } catch (loadError: unknown) {
        if (!cancelled) {
          setLinesError(loadError instanceof Error ? loadError.message : "Não foi possível carregar linhas.");
        }
      }
    }

    void loadLines();
    return () => { cancelled = true; };
  }, [companyFilter, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadCompanies() {
      setCompaniesLoading(true);
      setCompaniesError(null);
      try {
        const response = await companiesService.getAllItems();
        if (!cancelled) setCompanies(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setCompaniesError(
            loadError instanceof Error ? loadError.message : "Não foi possível carregar empresas.",
          );
        }
      } finally {
        if (!cancelled) setCompaniesLoading(false);
      }
    }

    void loadCompanies();
    return () => { cancelled = true; };
  }, []);

  async function handleCreateProduct(data: ProductInput) {
    await productsService.create(data);
    setCreateModalOpen(false);
    setPage(1);
    setRefreshKey((key) => key + 1);
  }

  async function handleUpdateProduct(data: ProductInput) {
    if (!editingProduct) return;
    await productsService.update(editingProduct.id, data);
    setEditingProduct(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleDeleteProduct() {
    if (!deletingProduct) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await productsService.delete(deletingProduct.id);
      setDeletingProduct(null);
      if (result?.items.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (deleteError: unknown) {
      setDeleteError(
        deleteError instanceof Error ? deleteError.message : "Não foi possível excluir o produto.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function openDeleteConfirmation(product: Product) {
    setDeleteError(null);
    setDeletingProduct(product);
  }

  const companyNames = new Map(companies.map((company) => [company.id, company.name]));

  return (
    <section aria-label="Produtos" className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <CreateButton onClick={() => setCreateModalOpen(true)}>Novo produto</CreateButton>

        <div role="search" className="flex flex-1 flex-wrap items-center justify-end gap-3">
          <input
            type="search"
            aria-label="Pesquisar produtos"
            placeholder="Pesquisar por código, linha ou nome"
            maxLength={100}
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary sm:w-72"
          />
          <select
            aria-label="Filtrar por empresa"
            value={companyFilter}
            onChange={(event) => {
              setCompanyFilter(event.target.value);
              setLineFilter("");
              setPage(1);
            }}
            disabled={companiesLoading || Boolean(companiesError)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50 sm:w-56"
          >
            <option value="">{companiesLoading ? "Carregando empresas..." : "Todas as empresas"}</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por linha"
            value={lineFilter}
            onChange={(event) => {
              setLineFilter(event.target.value);
              setPage(1);
            }}
            disabled={Boolean(linesError)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50 sm:w-52"
          >
            <option value="">Todas as linhas</option>
            {lines.map((line) => <option key={line} value={line}>{line}</option>)}
          </select>
        </div>
      </div>

      {companiesError && (
        <p role="alert" className="mb-4 text-red-600">Erro ao carregar empresas: {companiesError}</p>
      )}

      {linesError && (
        <p role="alert" className="mb-4 text-red-600">Erro ao carregar linhas: {linesError}</p>
      )}

      {loading && <p role="status">Carregando produtos...</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar produtos: {error}</p>}
      {!loading && !error && result?.items.length === 0 && (
        <p>{search || companyFilter || lineFilter ? "Nenhum produto encontrado para os filtros aplicados." : "Nenhum produto cadastrado."}</p>
      )}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <DataTable>
              <thead className="border-b border-border bg-surface-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Código</th>
                  <th scope="col" className="px-4 py-3">Linha</th>
                  <th scope="col" className="px-4 py-3">Produto</th>
                  <th scope="col" className="px-4 py-3">Peso</th>
                  <th scope="col" className="px-4 py-3">Empresa</th>
                  <th scope="col" className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((product) => (
                  <tr key={product.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{product.code}</td>
                    <td className="px-4 py-3">{product.line}</td>
                    <td className="px-4 py-3">
                      {product.name}
                      {product.description && <span className="block text-xs text-muted">{product.description}</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {product.weightKg > 0
                        ? formatWeight(product.weightKg)
                        : <span className="text-red-500">Sem peso</span>}
                    </td>
                    <td className="px-4 py-3">
                      {companyNames.get(product.companyId) ?? "Empresa não disponível"}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <UpdateButton
                          label={`Alterar produto ${product.name}`}
                          onClick={() => setEditingProduct(product)}
                        />
                        <DeleteButton
                          label={`Excluir produto ${product.name}`}
                          onClick={() => openDeleteConfirmation(product)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
          </DataTable>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        {!loading && !error && result && (
          <Pagination
            label="Paginação de produtos"
            page={result.page}
            totalPages={result.totalPages}
            onChange={setPage}
          />
        )}

        <div className="ml-auto flex items-center justify-end gap-2">
          <label htmlFor="product-page-size" className="text-sm text-muted">Itens por página</label>
          <select
            id="product-page-size"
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

      <Modal open={createModalOpen} title="Novo produto" onClose={() => setCreateModalOpen(false)}>
        {createModalOpen && (
          <ProductForm
            key="create"
            lines={lines}
            companies={companies}
            companiesLoading={companiesLoading}
            companiesError={companiesError}
            onSubmit={handleCreateProduct}
            onCancel={() => setCreateModalOpen(false)}
          />
        )}
      </Modal>
      <Modal open={editingProduct !== null} title="Alterar produto" onClose={() => setEditingProduct(null)}>
        {editingProduct && (
          <ProductForm
            key={editingProduct.id}
            product={editingProduct}
            lines={lines}
            companies={companies}
            companiesLoading={companiesLoading}
            companiesError={companiesError}
            onSubmit={handleUpdateProduct}
            onCancel={() => setEditingProduct(null)}
          />
        )}
      </Modal>
      <Modal
        open={deletingProduct !== null}
        title="Excluir produto"
        onClose={() => { if (!deleting) setDeletingProduct(null); }}
      >
        {deletingProduct && (
          <div className="space-y-5">
            <p>Deseja realmente apagar <strong>{deletingProduct.name}</strong>?</p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível excluir o produto: {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                disabled={deleting}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteProduct()}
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
