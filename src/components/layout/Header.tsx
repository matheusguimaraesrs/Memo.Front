"use client";

import { usePathname } from "next/navigation";
import { getActiveNavigationItem } from "@/src/config/navigation";
import ThemeSelector from "@/src/components/layout/ThemeSelector";

export default function Header() {
  const pathname = usePathname();
  const title = getActiveNavigationItem(pathname)?.label ?? "Memo";

  return (
    <header className="sticky top-0 z-10 ml-3 flex h-16 shrink-0 items-center justify-between rounded-l-2xl border border-border bg-surface px-6 shadow-sm">
      <span className="font-semibold text-foreground">{title}</span>
      <ThemeSelector />
    </header>
  );
}