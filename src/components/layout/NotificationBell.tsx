"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { DATA_CHANGED_EVENT } from "@/src/services/api";
import { notificationsService } from "@/src/services/notifications";
import type { OverdueSale } from "@/src/types/notification";

// Uma venda passa a vencer na virada do dia, mesmo sem nenhuma ação na tela.
const REFRESH_INTERVAL_MS = 60_000;
const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatDate(value: string) {
  return value.split("-").reverse().join("/");
}

export default function NotificationBell() {
  const pathname = usePathname();
  const panelId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const [sales, setSales] = useState<OverdueSale[] | null>(null);
  const [failed, setFailed] = useState(false);
  // O painel fica aberto apenas na página em que foi aberto.
  const open = openedAt === pathname;
  const count = sales?.length ?? 0;

  useEffect(() => {
    let cancelled = false;
    let latestRequest = 0;

    async function load() {
      const request = ++latestRequest;
      try {
        const response = await notificationsService.getOverdueSales();
        if (!cancelled && request === latestRequest) {
          setSales(response);
          setFailed(false);
        }
      } catch (error: unknown) {
        console.error("Não foi possível carregar as notificações.", error);
        if (!cancelled && request === latestRequest) setFailed(true);
      }
    }

    void load();
    const timer = setInterval(() => void load(), REFRESH_INTERVAL_MS);
    window.addEventListener(DATA_CHANGED_EVENT, load);

    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener(DATA_CHANGED_EVENT, load);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpenedAt(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenedAt(null);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={count > 0 ? `Notificações: ${count} em inadimplência` : "Notificações"}
        onClick={() => setOpenedAt(open ? null : pathname)}
        className="relative grid size-9 place-items-center rounded-full border border-border bg-surface-muted text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="size-5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        >
          <path d="M6 9a6 6 0 0 1 12 0c0 5 1.5 6.5 2 7H4c.5-.5 2-2 2-7Z" />
          <path d="M10 19.5a2.2 2.2 0 0 0 4 0" />
        </svg>
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-semibold text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
        >
          <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Notificações</h2>

          {failed && (
            <p role="alert" className="px-4 py-3 text-sm text-red-600">
              Não foi possível atualizar as notificações.
            </p>
          )}
          {!failed && sales === null && (
            <p role="status" className="px-4 py-3 text-sm text-muted">Carregando...</p>
          )}
          {!failed && sales?.length === 0 && (
            <p className="px-4 py-3 text-sm text-muted">Nenhuma notificação.</p>
          )}

          {sales && sales.length > 0 && (
            <ul className="max-h-96 overflow-y-auto">
              {sales.map((sale) => (
                <li key={sale.saleId} className="border-b border-border last:border-0">
                  <Link
                    href={`/sales?venda=${encodeURIComponent(sale.saleId)}`}
                    onClick={() => setOpenedAt(null)}
                    className="block space-y-1 px-4 py-3 text-sm hover:bg-surface-muted"
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-red-500">Inadimplência</span>
                      <span className="font-semibold">{currencyFormatter.format(sale.overdueAmount)}</span>
                    </span>
                    <span className="block font-medium">{sale.customerName ?? "Cliente não disponível"}</span>
                    <span className="block text-xs text-muted">
                      NF {sale.invoiceNumber} · {sale.overdueInstallments === 1
                        ? "1 parcela vencida"
                        : `${sale.overdueInstallments} parcelas vencidas`}
                    </span>
                    <span className="block text-xs text-muted">
                      Venceu em {formatDate(sale.oldestDueDate)} · há {sale.daysOverdue === 1
                        ? "1 dia"
                        : `${sale.daysOverdue} dias`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
