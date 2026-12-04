"use client";

import { useEffect, useState } from "react";
import { companiesService } from "@/src/services/companies";
import { customersService } from "@/src/services/customers";
import { productsService } from "@/src/services/products";
import { sellersService } from "@/src/services/sellers";
import type { Company } from "@/src/types/company";
import type { Customer } from "@/src/types/customer";
import type { PagedResponse } from "@/src/types/pagination";
import type { Product } from "@/src/types/product";
import type { Seller } from "@/src/types/seller";

const LOOKUP_PAGE_SIZE = 100;

async function loadAllItems<T>(
  getAll: (page: number, pageSize: number) => Promise<PagedResponse<T>>,
): Promise<T[]> {
  const firstPage = await getAll(1, LOOKUP_PAGE_SIZE);
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(firstPage.totalPages - 1, 0) }, (_, index) =>
      getAll(index + 2, LOOKUP_PAGE_SIZE),
    ),
  );
  return [...firstPage.items, ...remainingPages.flatMap(({ items }) => items)];
}

export interface OrderReferences {
  customers: Customer[];
  companies: Company[];
  sellers: Seller[];
  products: Product[];
  loading: boolean;
  error: string | null;
}

export function useOrderReferences() {
  const [references, setReferences] = useState<OrderReferences>({
    customers: [], companies: [], sellers: [], products: [], loading: true, error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [customers, companies, sellers, products] = await Promise.all([
          loadAllItems((page, size) => customersService.getAll(page, size)),
          loadAllItems((page, size) => companiesService.getAll(page, size)),
          loadAllItems((page, size) => sellersService.getAll(page, size)),
          loadAllItems((page, size) => productsService.getAll(page, size)),
        ]);
        if (!cancelled) setReferences({ customers, companies, sellers, products, loading: false, error: null });
      } catch (loadError: unknown) {
        if (!cancelled) {
          setReferences((current) => ({
            ...current,
            loading: false,
            error: loadError instanceof Error ? loadError.message : "Não foi possível carregar os cadastros.",
          }));
        }
      }
    }

    void load();
    return () => { cancelled = true; };
  }, []);

  return references;
}
