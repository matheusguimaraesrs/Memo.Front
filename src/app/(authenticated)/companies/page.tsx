"use client";

import { useEffect, useState } from "react";
import CreateButton from "@/src/components/ui/CreateButton";
import DeleteButton from "@/src/components/ui/DeleteButton";
import Modal from "@/src/components/ui/Modal";
import UpdateButton from "@/src/components/ui/UpdateButton";
import { companiesService } from "@/src/services/companies";
import type { Company, CompanyInput, CompanyPagedResponse } from "@/src/types/company";
import CompanyForm from "./CompanyForm";

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export default function CompaniesPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [result, setResult] = useState<CompanyPagedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCompanies() {
      setLoading(true);
      setError(null);
      try {
        const response = await companiesService.getAll(page, pageSize);
        if (!cancelled) setResult(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar empresas.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCompanies();
    return () => { cancelled = true; };
  }, [page, pageSize, refreshKey]);

  async function handleCreateCompany(data: CompanyInput) {
    await companiesService.create(data);
    setCreateModalOpen(false);
    setPage(1);
    setRefreshKey((key) => key + 1);
  }

  async function handleUpdateCompany(data: CompanyInput) {
    if (!editingCompany) return;
    await companiesService.update(editingCompany.id, data);
    setEditingCompany(null);
    setRefreshKey((key) => key + 1);
  }

  async function handleDeleteCompany() {
    if (!deletingCompany) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await companiesService.delete(deletingCompany.id);
      setDeletingCompany(null);
      if (result?.items.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (deleteError: unknown) {
      setDeleteError(
        deleteError instanceof Error ? deleteError.message : "Não foi possível excluir a empresa.",
      );
    } finally {
      setDeleting(false);
    }
  }

  function openDeleteConfirmation(company: Company) {
    setDeleteError(null);
    setDeletingCompany(company);
  }

  return (
    <section aria-labelledby="companies-title" className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 id="companies-title" className="text-2xl font-semibold">Empresas</h1>
        <CreateButton onClick={() => setCreateModalOpen(true)}>Nova empresa</CreateButton>
      </div>

      {loading && <p role="status">Carregando empresas...</p>}
      {error && <p role="alert" className="text-red-600">Erro ao carregar empresas: {error}</p>}
      {!loading && !error && result?.items.length === 0 && <p>Nenhuma empresa cadastrada.</p>}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Nome</th>
                  <th scope="col" className="px-4 py-3">Comissão</th>
                  <th scope="col" className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((company) => (
                  <tr key={company.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{company.name}</td>
                    <td className="px-4 py-3">{company.commission}%</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <UpdateButton
                          label={`Alterar empresa ${company.name}`}
                          onClick={() => setEditingCompany(company)}
                        />
                        <DeleteButton
                          label={`Excluir empresa ${company.name}`}
                          onClick={() => openDeleteConfirmation(company)}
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
          <nav aria-label="Paginação de empresas" className="flex items-center justify-start gap-3 text-sm text-muted">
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
          <label htmlFor="company-page-size" className="text-sm text-muted">Itens por página</label>
          <select
            id="company-page-size"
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

      <Modal open={createModalOpen} title="Nova empresa" onClose={() => setCreateModalOpen(false)}>
        {createModalOpen && (
          <CompanyForm
            key="create"
            onSubmit={handleCreateCompany}
            onCancel={() => setCreateModalOpen(false)}
          />
        )}
      </Modal>
      <Modal open={editingCompany !== null} title="Alterar empresa" onClose={() => setEditingCompany(null)}>
        {editingCompany && (
          <CompanyForm
            key={editingCompany.id}
            company={editingCompany}
            onSubmit={handleUpdateCompany}
            onCancel={() => setEditingCompany(null)}
          />
        )}
      </Modal>
      <Modal
        open={deletingCompany !== null}
        title="Excluir empresa"
        onClose={() => { if (!deleting) setDeletingCompany(null); }}
      >
        {deletingCompany && (
          <div className="space-y-5">
            <p>Deseja realmente apagar <strong>{deletingCompany.name}</strong>?</p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível excluir a empresa: {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDeletingCompany(null)}
                disabled={deleting}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteCompany()}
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
