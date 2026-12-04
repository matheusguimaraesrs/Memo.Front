"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { salesService } from "@/src/services/sales";
import type { Sale } from "@/src/types/sale";

export const SALE_PARAM = "venda";

// Abre a venda indicada na URL (ex.: vinda de uma notificação) e limpa o parâmetro em seguida,
// para que recarregar a página não reabra e um novo clique na mesma venda funcione.
export default function OpenSaleFromUrl({ onOpen }: { onOpen: (sale: Sale) => void }) {
  const router = useRouter();
  const saleId = useSearchParams().get(SALE_PARAM);
  const [error, setError] = useState<string | null>(null);

  const handleLoaded = useEffectEvent((sale: Sale) => {
    setError(null);
    onOpen(sale);
    router.replace("/sales", { scroll: false });
  });

  const handleFailed = useEffectEvent((loadError: unknown) => {
    setError(loadError instanceof Error ? loadError.message : "Não foi possível abrir a venda.");
    router.replace("/sales", { scroll: false });
  });

  useEffect(() => {
    if (!saleId) return;
    let cancelled = false;

    salesService.getById(saleId).then(
      (sale) => { if (!cancelled) handleLoaded(sale); },
      (loadError: unknown) => { if (!cancelled) handleFailed(loadError); },
    );

    return () => { cancelled = true; };
  }, [saleId]);

  return error ? <p role="alert" className="mb-4 text-red-600">Erro ao abrir a venda: {error}</p> : null;
}
