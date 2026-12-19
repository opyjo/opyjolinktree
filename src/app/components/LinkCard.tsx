"use client";

import { useState } from "react";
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
  CopyIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  GitHubIcon,
  TrashIcon,
} from "./Icons";

type LinkCardProps = {
  link: Link;
  variant?: "default" | "spotlight";
  isEditMode: boolean;
  isPendingDelete?: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onCopied?: (url: string) => void;
};

const statusConfig = {
  live: { label: "Live", dot: "bg-status-live" },
  internal: { label: "Internal", dot: "bg-status-internal" },
  legacy: { label: "Archive", dot: "bg-status-legacy" },
};

export default function LinkCard({
  link,
  variant = "default",
  isEditMode,
  isPendingDelete = false,
  onSelect,
  onEdit,
  onDelete,
  onCopied,
}: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const hostname = formatHostname(link.url);
  const status = statusConfig[link.status || "live"];
  const monogram = getMonogram(link);
  const toneClass = getCategoryTone(link.category);
  // Vercel apps are hidden rather than deleted.
  const removeAction = link.vercelProjectId
    ? link.hidden
      ? link.pending
        ? "Approve"
        : "Show"
      : "Hide"
    : "Delete";

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ok = await copyToClipboard(link.url);
    if (ok) {
      setCopied(true);
      onCopied?.(link.url);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <article
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label={`Inspect ${link.name}`}
      className={`group relative flex h-full cursor-pointer flex-col justify-between rounded-xl border bg-surface p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:shadow-lift focus-visible:border-accent ${
        isEditMode
          ? "border-accent/40 ring-1 ring-accent/15"
          : "border-hairline"
      } ${variant === "spotlight" ? "p-5 sm:p-6" : ""} ${
        link.hidden ? "opacity-60" : ""
      }`}
    >
      <div>
        {/* Top Row: Monogram + Identity + Quick Launch */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold tracking-tight ${toneClass} ${
                variant === "spotlight" ? "h-10 w-10 text-sm" : "h-9 w-9"
              }`}
              aria-hidden="true"
            >
              {monogram}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3
                  className={`truncate font-semibold tracking-tight text-ink ${
                    variant === "spotlight" ? "text-[17px]" : "text-[15px]"
                  }`}
                >
                  {link.name}
                </h3>
                {link.hidden && (
                  <span
                    title={link.pending ? "New Vercel project, hidden until you approve it" : "Hidden from the public index"}
                    className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider ${
                      link.pending
                        ? "border-accent/40 bg-accent-soft text-accent"
                        : "border-hairline bg-surface-muted text-ink-muted"
                    }`}
                  >
                    {link.pending ? "New" : "Hidden"}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                <span className="truncate">{link.category || "App"}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex shrink-0 items-center gap-1.5">
                  <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                  {status.label}
                </span>
                {link.tag && variant === "spotlight" && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-accent">
                      {link.tag}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right action cluster */}
          {isEditMode ? (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.();
                }}
                aria-label={`Edit ${link.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-hairline bg-surface-muted text-ink-secondary transition-colors hover:border-accent/40 hover:text-accent"
              >
                <EditIcon />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete?.();
                }}
                aria-label={
                  isPendingDelete
                    ? `Confirm delete ${link.name}`
                    : `${removeAction} ${link.name}`
                }
                title={
                  isPendingDelete
                    ? "Click again to delete"
                    : removeAction === "Delete"
                      ? "Delete"
                      : removeAction === "Approve"
                        ? "Approve and show publicly"
                        : `${removeAction} in the public index`
                }
                className={`flex h-7 items-center justify-center rounded-md border px-1.5 text-[10px] font-medium transition-colors ${
                  isPendingDelete
                    ? "border-red-500 bg-red-500 text-white"
                    : "border-hairline bg-surface-muted text-ink-secondary hover:border-red-400/50 hover:text-red-600"
                }`}
              >
                {isPendingDelete ? (
                  "Confirm?"
                ) : removeAction === "Hide" ? (
                  <EyeOffIcon />
                ) : removeAction !== "Delete" ? (
                  <EyeIcon />
                ) : (
                  <TrashIcon />
                )}
              </button>
            </div>
          ) : (
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Open ${link.name} live site`}
              title={`Open ${hostname}`}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-ink-muted transition-all duration-150 group-hover:border-hairline group-hover:bg-surface-muted group-hover:text-ink hover:!border-accent/40 hover:!bg-accent-soft hover:!text-accent"
            >
              <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          )}
        </div>

        {/* Summary */}
        <p
          className={`mt-3.5 text-[13px] leading-relaxed text-ink-secondary ${
            variant === "spotlight" ? "line-clamp-2" : "line-clamp-2"
          }`}
        >
          {link.description}
        </p>
      </div>

      {/* Bottom Metadata & Quick Copy Row */}
      <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-muted/65 px-2.5 py-1.5 transition-colors group-hover:bg-surface-muted">
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="min-w-0 truncate font-mono text-[11px] text-ink-secondary transition-colors hover:text-accent"
          >
            {hostname}
          </a>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy URL for ${link.name}`}
            className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            {copied ? (
              <>
                <CheckIcon className="h-3 w-3 text-status-live" />
                <span className="text-status-live">Copied</span>
              </>
            ) : (
              <CopyIcon className="h-3 w-3" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-hairline pt-3 text-[11px] text-ink-muted">
          <div className="flex min-w-0 items-center gap-2">
            {link.language && (
              <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-ink-secondary">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    link.language === "TypeScript"
                      ? "bg-[#3178c6]"
                      : "bg-[#d4a017]"
                  }`}
                />
                {link.language === "TypeScript" ? "TS" : "JS"}
              </span>
            )}
            <span className="truncate font-mono text-[10.5px]">
              {formatMonthYear(link.pushedAt, link.updatedAt)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {link.repoUrl && (
              <a
                href={link.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`View ${link.name} source code on GitHub`}
                title="View repository"
                className="inline-flex items-center gap-1 text-[11px] text-ink-muted transition-colors hover:text-ink"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Repo</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
