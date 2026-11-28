"use client";

import { useEffect, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import DeleteButton from "@/src/components/ui/DeleteButton";
import Modal from "@/src/components/ui/Modal";
import UpdateButton from "@/src/components/ui/UpdateButton";
import { customersService } from "@/src/services/customers";
import type { Customer, CustomerInput, CustomerPagedResponse } from "@/src/types/customer";
import CustomerForm from "./CustomerForm";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [result, setResult] = useState<CustomerPagedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCustomers() {
      setLoading(true);
      setError(null);
      try {
        const response = await customersService.getAll(page, pageSize);
        if (!cancelled) setResult(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar clientes.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCustomers();
    return () => { cancelled = true; };
  }, [page, pageSize, refreshKey]);

  async function handleCreateCustomer(data: CustomerInput) {
    await customersService.create(data);
    setCreateModalOpen(false);
    setPage(1);
    setRefreshKey((key) => key + 1);
  }

  async function handleUpdateCustomer(data: CustomerInput) {
    if (!editingCustomer) return;
    await customersService.update(editingCustomer.id, data);
    setEditingCustomer(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleDeleteCustomer() {
    if (!deletingCustomer) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await customersService.delete(deletingCustomer.id);
      setDeletingCustomer(null);
      if (result?.items.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (deleteError: unknown) {
      setDeleteError(
        deleteError instanceof Error ? deleteError.message : "Não foi possível excluir o cliente.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function openDeleteConfirmation(customer: Customer) {
    setDeleteError(null);
    setDeletingCustomer(customer);
  }

  return (
    <section aria-labelledby="customers-title" className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 id="customers-title" className="text-2xl font-semibold">Clientes</h1>
        <CreateButton onClick={() => setCreateModalOpen(true)}>Novo cliente</CreateButton>
      </div>

      {loading && <p role="status">Carregando clientes...</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar clientes: {error}</p>}
      {!loading && !error && result?.items.length === 0 && <p>Nenhum cliente cadastrado.</p>}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Nome</th>
                  <th scope="col" className="px-4 py-3">Endereço</th>
                  <th scope="col" className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((customer) => (
                  <tr key={customer.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{customer.name}</td>
                    <td className="px-4 py-3">
                      {customer.address.street}, {customer.address.number},{" "}
                      {customer.address.neighborhood}, {customer.address.city}/
                      {customer.address.state} — CEP {customer.address.postalCode}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <UpdateButton
                          label={`Alterar cliente ${customer.name}`}
                          onClick={() => setEditingCustomer(customer)}
                        />
                        <DeleteButton
                          label={`Excluir cliente ${customer.name}`}
                          onClick={() => openDeleteConfirmation(customer)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        {!loading && !error && result && (
          <nav aria-label="Paginação de clientes" className="flex items-center justify-start gap-3 text-sm text-muted">
            <button
              type="button"
              aria-label="Página anterior"
              disabled={page <= 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
              className="rounded-xl border border-border px-4 py-2 text-muted disabled:opacity-50"
            >
              {"<"}
            </button>
            <span className="text-muted">Página {result.page} de {Math.max(result.totalPages, 1)}</span>
            <button
              type="button"
              aria-label="Próxima página"
              disabled={page >= Math.max(result.totalPages, 1)}
              onClick={() => setPage((currentPage) => currentPage + 1)}
              className="rounded-xl border border-border px-4 py-2 text-muted disabled:opacity-50"
            >
              {">"}
            </button>
          </nav>
        )}

        <div className="ml-auto flex items-center justify-end gap-2">
          <label htmlFor="customer-page-size" className="text-sm text-muted">Itens por página</label>
          <select
            id="customer-page-size"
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

      <Modal open={createModalOpen} title="Novo cliente" onClose={() => setCreateModalOpen(false)}>
        {createModalOpen && (
          <CustomerForm
            key="create"
            onSubmit={handleCreateCustomer}
            onCancel={() => setCreateModalOpen(false)}
          />
        )}
      </Modal>
      <Modal open={editingCustomer !== null} title="Alterar cliente" onClose={() => setEditingCustomer(null)}>
        {editingCustomer && (
          <CustomerForm
            key={editingCustomer.id}
            customer={editingCustomer}
            onSubmit={handleUpdateCustomer}
            onCancel={() => setEditingCustomer(null)}
          />
        )}
      </Modal>
      <Modal
        open={deletingCustomer !== null}
        title="Excluir cliente"
        onClose={() => { if (!deleting) setDeletingCustomer(null); }}
      >
        {deletingCustomer && (
          <div className="space-y-5">
            <p>Deseja realmente apagar <strong>{deletingCustomer.name}</strong>?</p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível excluir o cliente: {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDeletingCustomer(null)}
                disabled={deleting}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteCustomer()}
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
