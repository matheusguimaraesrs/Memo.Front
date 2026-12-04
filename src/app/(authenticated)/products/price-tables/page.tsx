"use client";

import { useEffect, useState } from "react";
import { companiesService } from "@/src/services/companies";
import type { Company } from "@/src/types/company";
import { confirmDiscardChanges, setUnsavedChanges } from "@/src/utils/unsavedChanges";
import ImportPriceTable from "./ImportPriceTable";
import PriceTableEditor from "./PriceTableEditor";

export default function PriceTablesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState("");
  const [dirty, setDirty] = useState(false);
  const [importCount, setImportCount] = useState(0);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCompanies() {
      try {
        const response = await companiesService.getAllItems();
        if (!cancelled) setCompanies(response);
      } catch (loadError: unknown) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Não foi possível carregar empresas.");
        }
      } finally {
        if (!cancelled) setCompaniesLoading(false);
      }
    }

    void loadCompanies();
    return () => { cancelled = true; };
  }, []);

  // Evita perder preços digitados ao fechar ou recarregar a página.
  useEffect(() => {
    setUnsavedChanges(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      setUnsavedChanges(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  function selectCompany(nextCompanyId: string) {
    if (!confirmDiscardChanges()) return;
    setDirty(false);
    setImportMessage(null);
    setCompanyId(nextCompanyId);
  }

  return (
    <section aria-label="Tabelas de preços" className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <select
          aria-label="Empresa"
          value={companyId}
          onChange={(event) => selectCompany(event.target.value)}
          disabled={companiesLoading || Boolean(error)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50 sm:w-72"
        >
          <option value="">{companiesLoading ? "Carregando empresas..." : "Selecione uma empresa"}</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>{company.name}</option>
          ))}
        </select>
        <ImportPriceTable
          key={companyId}
          companyId={companyId}
          companyName={companies.find((company) => company.id === companyId)?.name ?? ""}
          disabled={!companyId}
          onBeforeImport={() => {
            if (!confirmDiscardChanges()) return false;
            // As edições descartadas somem da grade antes da importação.
            if (dirty) setImportCount((current) => current + 1);
            setDirty(false);
            setImportMessage(null);
            return true;
          }}
          onImported={(result) => {
            setImportCount((current) => current + 1);
            setImportMessage(`Tabela importada: ${result.products.length} produtos.`);
          }}
        />
      </div>
      {importMessage && <p role="status" className="text-sm text-muted">{importMessage}</p>}

      {error && <p role="alert" className="text-red-600">Erro ao carregar empresas: {error}</p>}
      {!companyId && !error && (
        <p className="text-muted">Escolha uma empresa para ver ou editar a tabela de preços.</p>
      )}
      {companyId && (
        <PriceTableEditor key={`${companyId}-${importCount}`} companyId={companyId} onDirtyChange={setDirty} />
      )}
    </section>
  );
}
