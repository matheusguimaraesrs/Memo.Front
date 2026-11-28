"use client"

import { useEffect, useState } from "react"
import CreateSellerForm from "./CreateSellerForm"
import UpdateSellerForm from "./UpdateSellerForm"
import Modal from "@/src/components/ui/Modal"
import CreateButton from "@/src/components/ui/CreateButton"
import UpdateButton from "@/src/components/ui/UpdateButton"
import DeleteButton from "@/src/components/ui/DeleteButton"
import { sellersService } from "@/src/services/sellers"
import type { Seller, SellerInput, SellerPagedResponse } from "@/src/types/seller"

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export default function SellersPage() {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState<number>(10);
    const [refreshKey, setRefreshKey] = useState(0);
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [createFormKey, setCreateFormKey] = useState(0);
    const [editingSeller, setEditingSeller] = useState<Seller | null>(null);
    const [deletingSeller, setDeletingSeller] = useState<Seller | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [result, setResult] = useState<SellerPagedResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function loadSellers() {
            setLoading(true);
            setError(null);

            try {
                const response = await sellersService.getAll(page, pageSize)
                
                if (!cancelled) {
                    setResult(response)
                }
            } catch (error: unknown) {
                if (!cancelled) {
                    setError(
                        error instanceof Error ? error.message : "Não foi possível carregar vendedores.",
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false)
                }
            }
        }
        
        void loadSellers();

        return () => { cancelled = true };
    }, [page, pageSize, refreshKey]);

    async function handleCreateSeller(data: SellerInput) {
        await sellersService.create(data);
        setCreateModalOpen(false);
        setPage(1);
        setRefreshKey((currentKey) => currentKey + 1);
    }

    async function handleUpdateSeller(data: SellerInput) {
        if (!editingSeller) return;

        await sellersService.update(editingSeller.id, data);
        setEditingSeller(null);
        setRefreshKey((currentKey) => currentKey + 1);
    }

    async function handleDeleteSeller() {
        if (!deletingSeller) return;

        setDeleting(true);
        setDeleteError(null);
        try {
            await sellersService.delete(deletingSeller.id);
            setDeletingSeller(null);

            if (result?.items.length === 1 && page > 1) {
                setPage((currentPage) => currentPage - 1);
            } else {
                setRefreshKey((currentKey) => currentKey + 1);
            }
        } catch (deleteError: unknown) {
            setDeleteError(
                deleteError instanceof Error
                    ? deleteError.message
                    : "Não foi possível excluir o vendedor.",
            );
        } finally {
            setDeleting(false);
        }
    }

    function openCreateModal() {
        setCreateFormKey((currentKey) => currentKey + 1);
        setCreateModalOpen(true);
    }

    function openDeleteConfirmation(seller: Seller) {
        setDeleteError(null);
        setDeletingSeller(seller);
    }

    return (
    <section aria-labelledby="sellers-title" className="mx-auto w-full max-w-7xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <CreateButton
          onClick={openCreateModal}
        >
          Novo vendedor
        </CreateButton>
      </div>

      {loading && <p role="status">Carregando vendedores...</p>}

      {error && (
        <p role="alert" className="text-red-600">
          Erro ao carregar vendedores: {error}
        </p>
      )}

      {!loading && !error && result?.items.length === 0 && (
        <p>Nenhum vendedor cadastrado.</p>
      )}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Nome</th>
                  <th scope="col" className="px-4 py-3">Login</th>
                  <th scope="col" className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((seller) => (
                  <tr key={seller.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{seller.name}</td>
                    <td className="px-4 py-3">{seller.login}</td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <UpdateButton
                          label={`Alterar vendedor ${seller.name}`}
                          onClick={() => setEditingSeller(seller)}
                        />
                        <DeleteButton
                          label={`Excluir vendedor ${seller.name}`}
                          onClick={() => openDeleteConfirmation(seller)}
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
          <nav
            aria-label="Paginação de vendedores"
            className="flex items-center justify-start gap-3 text-sm text-muted"
          >
            <button
              type="button"
              aria-label="Página anterior"
              disabled={page <= 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
              className="rounded-xl border border-border px-4 py-2 text-muted disabled:opacity-50"
            >
              {"<"}
            </button>

            <span className="text-muted">
              Página {result.page} de {Math.max(result.totalPages, 1)}
            </span>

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
          <label htmlFor="page-size" className="text-sm text-muted">
            Itens por página
          </label>
          <select
            id="page-size"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Modal
        open={createModalOpen}
        title="Novo vendedor"
        onClose={() => setCreateModalOpen(false)}
      >
        <CreateSellerForm
          key={createFormKey}
          onSubmit={handleCreateSeller}
          onCancel={() => setCreateModalOpen(false)}
        />
      </Modal>

      <Modal
        open={editingSeller !== null}
        title="Alterar vendedor"
        onClose={() => setEditingSeller(null)}
      >
        {editingSeller && (
          <UpdateSellerForm
            key={editingSeller.id}
            seller={editingSeller}
            onSubmit={handleUpdateSeller}
            onCancel={() => setEditingSeller(null)}
          />
        )}
      </Modal>

      <Modal
        open={deletingSeller !== null}
        title="Excluir vendedor"
        onClose={() => {
          if (!deleting) setDeletingSeller(null);
        }}
      >
        {deletingSeller && (
          <div className="space-y-5">
            <p>
              Deseja realmente apagar <strong>{deletingSeller.name}</strong>?
            </p>
            {deleteError && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                Não foi possível excluir o vendedor: {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDeletingSeller(null)}
                disabled={deleting}
                className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteSeller()}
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