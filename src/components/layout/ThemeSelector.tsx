"use client";

import { useEffect, useSyncExternalStore } from "react";

type ThemePreference = "light" | "dark";

const STORAGE_KEY = "memo-theme";
const CHANGE_EVENT = "memo-theme-change";
const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)";
let cachedTheme: ThemePreference | undefined;

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "light" || value === "dark";
}

function applyTheme(theme: ThemePreference) {
  document.documentElement.dataset.theme = theme;
}

function getSystemTheme(): ThemePreference {
  return window.matchMedia(COLOR_SCHEME_QUERY).matches ? "dark" : "light";
}

function getThemePreference(): ThemePreference {
  if (cachedTheme) return cachedTheme;

  let savedTheme: string | null = null;
  try {
    savedTheme = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Não foi possível ler a preferência de tema salva.", error);
  }

  cachedTheme = isThemePreference(savedTheme) ? savedTheme : getSystemTheme();
  return cachedTheme;
}

function subscribeToThemePreference(onChange: () => void) {
  function handleStorageChange() {
    cachedTheme = undefined;
    onChange();
  }

  window.addEventListener("storage", handleStorageChange);
  window.addEventListener(CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", handleStorageChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export default function ThemeSelector() {
  const theme = useSyncExternalStore(
    subscribeToThemePreference,
    getThemePreference,
    (): ThemePreference => "light",
  );
  const isDark = theme === "dark";

  useEffect(() => applyTheme(theme), [theme]);

  function setThemePreference(preference: ThemePreference) {
    cachedTheme = preference;

    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch (error) {
      console.error("Não foi possível salvar a preferência de tema.", error);
    }

    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={`Alternar para o modo ${isDark ? "claro" : "escuro"}`}
        onClick={() => setThemePreference(isDark ? "light" : "dark")}
        className="relative flex h-8 w-16 items-center rounded-full border border-border bg-surface-muted p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span
          className={`absolute top-1/2 z-10 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-sm transition-all duration-200 ${
            isDark ? "right-1" : "left-1"
          }`}
        >
          {isDark ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className="size-3.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.7"
            >
              <path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
              <path d="M16.5 3.5v3M15 5h3M20 8v2M19 9h2" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              className="size-3.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.7"
            >
              <circle cx="12" cy="12" r="3.5" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          )}
        </span>
      </button>
    </div>
  );
}
