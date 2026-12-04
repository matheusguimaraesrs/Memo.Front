"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getActiveNavigationItem } from "@/src/config/navigation";
import NotificationBell from "@/src/components/layout/NotificationBell";
import ThemeSelector from "@/src/components/layout/ThemeSelector";
import { confirmDiscardChanges } from "@/src/utils/unsavedChanges";

export default function Header() {
  const pathname = usePathname();
  const item = getActiveNavigationItem(pathname);
  // Algumas páginas têm no cabeçalho um título diferente do nome no menu.
  const title = item ? ("headerTitle" in item ? item.headerTitle : item.label) : "Memo";
  const tabs = item && "tabs" in item ? item.tabs : null;

  return (
    <header className="sticky top-0 z-10 ml-3 flex h-16 shrink-0 items-center justify-between rounded-l-2xl border border-border bg-surface px-6 shadow-sm">
      {/* O título não aparece, mas continua disponível para leitores de tela. */}
      <h1 className="sr-only">{title}</h1>
      {tabs && (
        <nav aria-label={`Seções de ${title}`} className="flex h-full gap-6">
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                onNavigate={(event) => {
                  if (!active && !confirmDiscardChanges()) event.preventDefault();
                }}
                className={`flex items-center border-b-2 px-1 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      )}
      <div className="ml-auto flex items-center gap-3">
        <NotificationBell />
        <ThemeSelector />
      </div>
    </header>
  );
}