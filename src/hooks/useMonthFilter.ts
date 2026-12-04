"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { getBusinessToday, getMonthRange } from "@/src/utils/dates";

export type Month = { year: number; month: number };

const subscribe = () => () => {};
const getCurrentMonth = () => getBusinessToday().slice(0, 7);
const getServerMonth = () => "";

/** Mês filtrado na listagem: o vigente, até o usuário escolher outro. */
export function useMonthFilter() {
  // A data só existe no navegador: a página pode ter sido gerada em outro mês.
  const current = useSyncExternalStore(subscribe, getCurrentMonth, getServerMonth);
  const [chosen, setChosen] = useState<Month | null>(null);
  const selected = useMemo(() => {
    if (chosen) return chosen;
    if (!current) return null;
    const [year, month] = current.split("-").map(Number);
    return { year, month };
  }, [chosen, current]);
  const range = useMemo(() => selected ? getMonthRange(selected.year, selected.month) : null, [selected]);

  return { selected, range, select: setChosen };
}
