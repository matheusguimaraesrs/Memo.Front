"use client";

import { usePathname } from "next/navigation";
import { getActiveNavigationItem } from "@/src/config/navigation";
import NotificationBell from "@/src/components/layout/NotificationBell";
import ThemeSelector from "@/src/components/layout/ThemeSelector";

export default function Header() {
  const pathname = usePathname();
  const item = getActiveNavigationItem(pathname);
  // Algumas páginas têm no cabeçalho um título diferente do nome no menu.
  const title = item ? ("headerTitle" in item ? item.headerTitle : item.label) : "Memo";

  return (
    <header className="sticky top-0 z-10 ml-3 flex h-16 shrink-0 items-center justify-between rounded-l-2xl border border-border bg-surface px-6 shadow-sm">
      <h1 className="font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-3">
        <NotificationBell />
        <ThemeSelector />
      </div>
    </header>
  );
}