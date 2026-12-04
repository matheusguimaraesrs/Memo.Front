"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  getActiveNavigationItem,
  navigationItems,
} from "@/src/config/navigation";
import type { NavigationIconName } from "@/src/config/navigation";

function NavigationIcon({ name }: { name: NavigationIconName }) {
  const iconProps = {
    viewBox: "0 0 24 24",
    className: "size-4 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.75,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...iconProps}>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </svg>
      );
    case "package":
      return (
        <svg {...iconProps}>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="m12 12 8-4.5M12 12 4 7.5M12 12v9" />
        </svg>
      );
    case "users":
      return (
        <svg {...iconProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "seller":
      return (
        <svg {...iconProps}>
          <circle cx="10" cy="8" r="4" />
          <path d="M4 21v-1a6 6 0 0 1 11.5-2.5M16 19l2 2 4-4" />
        </svg>
      );
    case "orders":
      return (
        <svg {...iconProps}>
          <path d="M9 4h6v3H9z" />
          <path d="M9 5H5v16h14V5h-4" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      );
    case "sales":
      return (
        <svg {...iconProps}>
          <path d="M4 4h16v16H4z" />
          <path d="M8 8h8M8 12h3m-3 4h8m-1-5 2 2 3-3" />
        </svg>
      );
    case "building":
      return (
        <svg {...iconProps}>
          <path d="M3 21h18M5 21V5l7-3 7 3v16" />
          <path d="M9 9h1m4 0h1m-6 4h1m4 0h1M10 21v-4h4v4" />
        </svg>
      );
    default:
      return null;
  }
}

export default function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const activeItem = getActiveNavigationItem(pathname);

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col overflow-hidden rounded-r-2xl border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-in-out ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      <div className="relative flex h-20 shrink-0 items-center border-b border-sidebar-border">
        <Link
          href="/home"
          aria-label="Memo"
          className="relative flex h-full w-full items-center justify-center px-4"
        >
          <span
            className={`absolute grid place-items-center transition-all duration-300 ${
              isCollapsed ? "left-1 size-10" : "left-3 size-14"
            }`}
          >
            <Image
              src="/memo-logo.png"
              alt=""
              width={566}
              height={513}
              className={`w-auto transition-all duration-300 ${
                isCollapsed ? "h-8" : "h-11"
              }`}
              loading="eager"
            />
          </span>
          <span
            className={`text-lg font-semibold text-sidebar-foreground transition-opacity duration-200 ${
              isCollapsed ? "opacity-0" : "opacity-100"
            }`}
          >
            Memo
          </span>
        </Link>
        <button
          type="button"
          aria-label={isCollapsed ? "Expandir sidebar" : "Minimizar sidebar"}
          aria-expanded={!isCollapsed}
          aria-controls="primary-navigation"
          title={isCollapsed ? "Expandir sidebar" : "Minimizar sidebar"}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          className={`absolute grid size-8 place-items-center rounded-lg text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-foreground ${
            isCollapsed ? "right-1" : "right-3"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      <nav
        id="primary-navigation"
        aria-label="Navegação principal"
        className="flex-1 space-y-2 p-3"
      >
        {navigationItems.map(({ href, label, icon }) => {
          const active = activeItem?.href === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              aria-label={isCollapsed ? label : undefined}
              title={isCollapsed ? label : undefined}
              className={`flex items-center gap-3 rounded-xl py-2 text-sm transition-all duration-200 ${
                isCollapsed ? "justify-center px-0" : "justify-start px-3"
              } ${
                active
                  ? "bg-sidebar-active font-semibold text-white"
                  : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"
              }`}
            >
              <NavigationIcon name={icon} />
              <span
                className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                  isCollapsed
                    ? "max-w-0 -translate-x-1 opacity-0"
                    : "max-w-40 translate-x-0 opacity-100"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}