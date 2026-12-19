"use client";

import { MoonIcon, SunIcon } from "./Icons";

export function toggleDocumentTheme(): "light" | "dark" {
  const isDark = document.documentElement.classList.toggle("dark");
  const next = isDark ? "dark" : "light";
  try {
    localStorage.setItem("opyjo-theme", next);
  } catch {
    // ignore storage errors
  }
  return next;
}

export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={() => toggleDocumentTheme()}
      aria-label="Toggle color theme"
      title="Toggle light / dark mode"
      className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
    >
      <SunIcon className="hidden h-4 w-4 dark:block" />
      <MoonIcon className="block h-4 w-4 dark:hidden" />
    </button>
  );
}
