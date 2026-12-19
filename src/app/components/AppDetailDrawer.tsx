"use client";

import { useEffect, useState } from "react";
import type { Link } from "@/types/link";
import {
  copyToClipboard,
  formatHostname,
  formatMonthYear,
  getCategoryTone,
  getMonogram,
} from "@/lib/utils";
import {
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  GitHubIcon,
  TrashIcon,
  EyeIcon,
  EyeOffIcon,
  VercelMark,
} from "./Icons";

type AppDetailDrawerProps = {
  link: Link | null;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (link: Link) => void;
  onDelete: (id: string) => void;
  isPendingDelete: boolean;
  onCopied?: (url: string) => void;
};

const statusText = {
  live: { label: "Live on Vercel", dot: "bg-status-live" },
  internal: { label: "Internal Workspace", dot: "bg-status-internal" },
  legacy: { label: "Archived Build", dot: "bg-status-legacy" },
};

export default function AppDetailDrawer({
  link,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
  isPendingDelete,
  onCopied,
}: AppDetailDrawerProps) {
  const [copiedForId, setCopiedForId] = useState<string | null>(null);
  const copiedUrl = Boolean(link && copiedForId === link.id);

  useEffect(() => {
    if (!link) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [link, onClose]);

  if (!link) return null;

  const status = statusText[link.status || "live"];
  const hostname = formatHostname(link.url);
  const removeAction = link.vercelProjectId
    ? link.hidden
      ? link.pending
        ? "Approve"
        : "Show"
      : "Hide"
    : "Delete";

  const handleCopy = async () => {
    const ok = await copyToClipboard(link.url);
    if (ok) {
      setCopiedForId(link.id);
      onCopied?.(link.url);
      setTimeout(() => {
        setCopiedForId((prev) => (prev === link.id ? null : prev));
      }, 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-app-title"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface shadow-overlay animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
            <VercelMark className="h-2.5 w-2.5 text-ink" />
            <span>App Record</span>
            {link.repoName && (
              <>
                <span>/</span>
                <span className="truncate text-ink-secondary">{link.repoName}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application details"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-ink-muted transition-colors hover:border-hairline hover:bg-surface-muted hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl font-mono text-base font-semibold ${getCategoryTone(
                link.category
              )}`}
            >
              {getMonogram(link)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="drawer-app-title"
                  className="font-display text-2xl font-medium leading-tight tracking-tight text-ink"
                >
                  {link.name}
                </h2>
                {link.hidden && (
                  <span className="rounded border border-hairline bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                    {link.pending ? "New · not approved" : "Hidden"}
                  </span>
                )}
                {link.featured && (
                  <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-accent">
                    Featured
                  </span>
                )}
              </div>
              <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                <span>{status.label}</span>
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-ink-secondary">
            {link.description}
          </p>

          {/* Primary Actions */}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <span>Launch Live App</span>
              <ArrowUpRightIcon className="h-4 w-4" />
            </a>
            {link.repoUrl && (
              <a
                href={link.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-hairline bg-surface-muted/60 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-surface-muted"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>Source</span>
              </a>
            )}
          </div>

          {/* URL Copy Strip */}
          <div className="mt-6">
            <label className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
              Production URL
            </label>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-surface-muted/50 px-3 py-2">
              <span className="min-w-0 truncate font-mono text-xs text-ink">
                https://{hostname}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-hairline bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
              >
                {copiedUrl ? (
                  <>
                    <CheckIcon className="h-3 w-3 text-status-live" />
                    <span className="text-status-live">Copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Structured Metadata Ledger */}
          <div className="mt-6 overflow-hidden rounded-xl border border-hairline">
            <dl className="divide-y divide-hairline text-sm">
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Category</dt>
                <dd className="font-medium text-ink">
                  {link.category || "Utilities"}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Hosting</dt>
                <dd className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <VercelMark className="h-2.5 w-2.5" />
                  Vercel
                </dd>
              </div>
              {link.language && (
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="text-ink-muted">Primary Language</dt>
                  <dd className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        link.language === "TypeScript"
                          ? "bg-[#3178c6]"
                          : "bg-[#d4a017]"
                      }`}
                    />
                    {link.language}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Last Pushed</dt>
                <dd className="font-mono text-xs text-ink">
                  {formatMonthYear(link.pushedAt, link.updatedAt)}
                </dd>
              </div>
              {link.tag && (
                <div className="flex items-center justify-between px-4 py-3">
                  <dt className="text-ink-muted">Label</dt>
                  <dd className="font-mono text-[11px] uppercase tracking-wider text-accent">
                    {link.tag}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Tech stack */}
          {link.stack && link.stack.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2.5 font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
                Stack & Integrations
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {link.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-hairline bg-surface-muted/60 px-2.5 py-1 font-mono text-[11px] text-ink-secondary"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Admin footer actions */}
        {isAdmin && (
          <div className="flex items-center gap-2 border-t border-hairline bg-surface-muted/40 px-6 py-4">
            <button
              type="button"
              onClick={() => onEdit(link)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <EditIcon />
              <span>Edit record</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(link.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                isPendingDelete
                  ? "border-red-500 bg-red-500 text-white"
                  : "border-hairline bg-surface text-ink-secondary hover:border-red-400/50 hover:text-red-600"
              }`}
            >
              {removeAction === "Hide" ? (
                <EyeOffIcon />
              ) : removeAction !== "Delete" ? (
                <EyeIcon />
              ) : (
                <TrashIcon />
              )}
              <span>
                {isPendingDelete
                  ? "Confirm delete"
                  : removeAction === "Delete"
                    ? "Delete"
                    : link.pending
                      ? "Approve & show"
                      : `${removeAction} in index`}
              </span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
