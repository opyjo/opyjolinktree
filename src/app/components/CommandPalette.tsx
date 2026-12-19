"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Link } from "@/types/link";
import { formatHostname, getCategoryTone, getMonogram } from "@/lib/utils";
import {
  ArrowUpRightIcon,
  GridIcon,
  ListIcon,
  MoonIcon,
  SearchIcon,
} from "./Icons";

type CommandPaletteProps = {
  open: boolean;
  links: Link[];
  onClose: () => void;
  onSelectApp: (link: Link) => void;
  onSetView: (view: "grid" | "table") => void;
  onToggleTheme: () => void;
  onCopyDirectoryUrl: () => void;
};

export default function CommandPalette(props: CommandPaletteProps) {
  if (!props.open) return null;
  return <CommandPaletteDialog {...props} />;
}

function CommandPaletteDialog({
  links,
  onClose,
  onSelectApp,
  onSetView,
  onToggleTheme,
  onCopyDirectoryUrl,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(id);
  }, []);

  const matchedApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return links.slice(0, 8);
    return links
      .filter((link) => {
        const haystack = [
          link.name,
          link.repoName,
          link.description,
          link.category,
          link.url,
          link.language,
          ...(link.stack || []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 12);
  }, [links, query]);

  const quickActions = useMemo(() => {
    const base = [
      {
        id: "action-grid",
        label: "Switch to Grid view",
        hint: "View",
        icon: <GridIcon className="h-3.5 w-3.5" />,
        run: () => onSetView("grid"),
      },
      {
        id: "action-table",
        label: "Switch to Index table view",
        hint: "View",
        icon: <ListIcon className="h-3.5 w-3.5" />,
        run: () => onSetView("table"),
      },
      {
        id: "action-theme",
        label: "Toggle light / dark theme",
        hint: "Theme",
        icon: <MoonIcon className="h-3.5 w-3.5" />,
        run: onToggleTheme,
      },
      {
        id: "action-copy",
        label: "Copy directory URL",
        hint: "Share",
        icon: <ArrowUpRightIcon className="h-3.5 w-3.5" />,
        run: onCopyDirectoryUrl,
      },
    ];
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((a) => a.label.toLowerCase().includes(q));
  }, [query, onSetView, onToggleTheme, onCopyDirectoryUrl]);

  const totalItems = matchedApps.length + quickActions.length;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (totalItems > 0 ? (prev + 1) % totalItems : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          totalItems > 0 ? (prev - 1 + totalItems) % totalItems : 0
        );
      } else if (e.key === "Enter" && totalItems > 0) {
        e.preventDefault();
        if (activeIndex < matchedApps.length) {
          const app = matchedApps[activeIndex];
          if (e.shiftKey && app.repoUrl) {
            window.open(app.repoUrl, "_blank", "noopener,noreferrer");
          } else {
            window.open(app.url, "_blank", "noopener,noreferrer");
          }
          onClose();
        } else {
          const action = quickActions[activeIndex - matchedApps.length];
          action?.run();
          onClose();
        }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [activeIndex, matchedApps, quickActions, totalItems, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search applications"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-surface shadow-overlay animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3.5">
          <SearchIcon className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={`Search ${links.length} Vercel apps, stacks, or commands...`}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="hidden rounded border border-hairline bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {matchedApps.length > 0 && (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Applications ({matchedApps.length})
              </div>
              {matchedApps.map((app, i) => {
                const selected = i === activeIndex;
                return (
                  <div
                    key={app.id}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={() => {
                      onSelectApp(app);
                      onClose();
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 transition-colors ${
                      selected ? "bg-surface-muted" : "hover:bg-surface-muted/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-semibold ${getCategoryTone(
                          app.category
                        )}`}
                      >
                        {getMonogram(app)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-ink">
                          {app.name}
                        </div>
                        <div className="truncate font-mono text-[10.5px] text-ink-muted">
                          {formatHostname(app.url)}
                        </div>
                      </div>
                    </div>
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                      }}
                      className="flex shrink-0 items-center gap-1 rounded px-2 py-1 font-mono text-[10px] text-ink-muted transition-colors hover:bg-surface hover:text-accent"
                    >
                      <span>Open</span>
                      <ArrowUpRightIcon className="h-3 w-3" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}

          {quickActions.length > 0 && (
            <div>
              <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                Quick Actions
              </div>
              {quickActions.map((action, j) => {
                const idx = matchedApps.length + j;
                const selected = idx === activeIndex;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      action.run();
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      selected ? "bg-surface-muted" : "hover:bg-surface-muted/60"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-[13px] text-ink">
                      <span className="text-ink-muted">{action.icon}</span>
                      <span>{action.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {action.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {matchedApps.length === 0 && quickActions.length === 0 && (
            <div className="py-10 text-center text-sm text-ink-muted">
              No matching apps or actions for &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-surface-muted/40 px-4 py-2 font-mono text-[10px] text-ink-muted">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Launch live</span>
            <span className="hidden sm:inline">⇧↵ Open repo</span>
          </div>
          <span>Click row to inspect</span>
        </div>
      </div>
    </div>
  );
}
