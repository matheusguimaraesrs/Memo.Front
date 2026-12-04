"use client";

import { useRef, useState, type ChangeEvent } from "react";
import DataTable from "@/src/components/ui/DataTable";
import Modal from "@/src/components/ui/Modal";
import { priceTablesService } from "@/src/services/priceTables";
import type { ImportStatus, PriceTableImport } from "@/src/types/priceTable";
import { formatCurrency, formatWeight, getTierLabel } from "@/src/utils/pricing";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const STATUS_LABELS: Record<ImportStatus, string> = {
  NEW: "Novo",
  UPDATED: "Atualizado",
  RESTORED: "Restaurado",
  UNCHANGED: "Sem mudança",
};

interface ImportPriceTableProps {
  companyId: string;
  companyName: string;
  disabled: boolean;
  /** Permite à tela recusar a importação, por exemplo para não descartar edições. */
  onBeforeImport: () => boolean;
  onImported: (result: PriceTableImport) => void;
}

function formatMonth(value: string) {
  const [year, month] = value.split("-");
  return `${month}/${year}`;
}

export default function ImportPriceTable({
  companyId,
  companyName,
  disabled,
  onBeforeImport,
  onImported,
}: ImportPriceTableProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PriceTableImport | null>(null);
  const [busy, setBusy] = useState<"reading" | "importing" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (busy === "importing") return;
    setFile(null);
    setPreview(null);
    setError(null);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    // Limpa o campo para que o mesmo arquivo possa ser escolhido de novo.
    event.target.value = "";
    if (!selected) return;
    setPreview(null);
    setError(null);
    setFile(selected);
    if (selected.size > MAX_FILE_BYTES) {
      setError("O arquivo deve ter no máximo 5 MB.");
      return;
    }

    setBusy("reading");
    try {
      setPreview(await priceTablesService.importPdf(companyId, selected));
    } catch (readError: unknown) {
      setError(readError instanceof Error ? readError.message : "Não foi possível ler o PDF.");
    } finally {
      setBusy(null);
    }
  }

  async function handleConfirm() {
    if (!file) return;
    setError(null);
    setBusy("importing");
    try {
      const result = await priceTablesService.importPdf(companyId, file, true);
      setFile(null);
      setPreview(null);
      onImported(result);
    } catch (importError: unknown) {
      setError(importError instanceof Error ? importError.message : "Não foi possível importar a tabela.");
    } finally {
      setBusy(null);
    }
  }

  function count(status: ImportStatus) {
    return preview?.products.filter((product) => product.status === status).length ?? 0;
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={handleFile} className="hidden" />
      <button
        type="button"
        onClick={() => { if (onBeforeImport()) inputRef.current?.click(); }}
        disabled={disabled || busy !== null}
        title={disabled ? "Selecione uma empresa para importar" : undefined}
        className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        Importar tabela
      </button>

      <Modal open={file !== null} title="Importar tabela" onClose={close} wide>
        <div className="space-y-4">
          <p className="text-sm text-muted">
            {file?.name} → <strong className="text-foreground">{companyName}</strong>
          </p>
          {busy === "reading" && <p role="status">Lendo o PDF...</p>}
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          {preview && (
            <>
              <div className="rounded-xl bg-surface-muted p-4 text-sm">
                <p className="font-medium">{preview.name} · {formatMonth(preview.referenceMonth)}</p>
                <p className="text-muted">
                  {preview.products.length} produtos: {count("NEW")} novos, {count("UPDATED")} atualizados,{" "}
                  {count("RESTORED")} restaurados e {count("UNCHANGED")} sem mudança no cadastro.
                </p>
                <p className="mt-1 text-muted">
                  A tabela de preços da empresa será substituída. Vendas já registradas não mudam.
                </p>
              </div>

              {preview.warnings.length > 0 && (
                <ul role="alert" className="space-y-1 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-600">
                  {preview.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                </ul>
              )}
              {preview.removedFromTable.length > 0 && (
                <div className="rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-600">
                  <p className="font-medium">Não estão no PDF e ficarão sem preço (o cadastro é mantido):</p>
                  <ul className="max-h-24 overflow-y-auto">
                    {preview.removedFromTable.map((product) => <li key={product}>{product}</li>)}
                  </ul>
                </div>
              )}

              <div className="max-h-[45dvh] overflow-y-auto">
                <DataTable>
                  <thead className="border-b border-border bg-surface-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2">Linha</th>
                      <th scope="col" className="px-3 py-2">Código</th>
                      <th scope="col" className="min-w-56 px-3 py-2">Produto</th>
                      {preview.tierStartsKg.map((start, index) => (
                        <th key={start} scope="col" className="px-3 py-2">{getTierLabel(preview.tierStartsKg, index)}</th>
                      ))}
                      <th scope="col" className="px-3 py-2">Carga fechada</th>
                      <th scope="col" className="px-3 py-2">Cadastro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.products.map((product) => (
                      <tr key={product.code} className="border-b border-border last:border-0">
                        <td className="px-3 py-2">{product.line}</td>
                        <td className="px-3 py-2">{product.code}</td>
                        <td className="px-3 py-2">
                          {product.name}
                          <span className="block text-xs text-muted">{formatWeight(product.weightKg)}</span>
                        </td>
                        {product.tierPrices.map((price, index) => (
                          <td key={preview.tierStartsKg[index]} className="whitespace-nowrap px-3 py-2">
                            {formatCurrency(price)}
                          </td>
                        ))}
                        <td className="whitespace-nowrap px-3 py-2">{formatCurrency(product.fullLoadPrice)}</td>
                        <td className="whitespace-nowrap px-3 py-2">{STATUS_LABELS[product.status]}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </div>
            </>
          )}

          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={close}
              disabled={busy === "importing"}
              className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={!preview || busy !== null}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
            >
              {busy === "importing" ? "Importando..." : "Confirmar importação"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
