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
  GitHubIcon,
  TrashIcon,
  EyeIcon,
  EyeOffIcon,
} from "./Icons";

type AppIndexTableProps = {
  links: Link[];
  isEditMode: boolean;
  deleteConfirmId: string | null;
  onSelect: (link: Link) => void;
  onEdit: (link: Link) => void;
  onDelete: (id: string) => void;
  onCopied?: (url: string) => void;
};

const statusDot = {
  live: "bg-status-live",
  internal: "bg-status-internal",
  legacy: "bg-status-legacy",
};

export default function AppIndexTable({
  links,
  isEditMode,
  deleteConfirmId,
  onSelect,
  onEdit,
  onDelete,
  onCopied,
}: AppIndexTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (e: React.MouseEvent, link: Link) => {
    e.stopPropagation();
    const ok = await copyToClipboard(link.url);
    if (ok) {
      setCopiedId(link.id);
      onCopied?.(link.url);
      setTimeout(() => setCopiedId((prev) => (prev === link.id ? null : prev)), 1600);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-hairline bg-surface-muted/45 font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
              <th className="py-3 pl-5 pr-3 font-medium">Application</th>
              <th className="px-3 py-3 font-medium">Category</th>
              <th className="px-3 py-3 font-medium">Deployment URL</th>
              <th className="px-3 py-3 font-medium">Stack</th>
              <th className="px-3 py-3 font-medium">Updated</th>
              <th className="py-3 pl-3 pr-5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {links.map((link) => {
              const hostname = formatHostname(link.url);
              const isCopied = copiedId === link.id;
              const isPendingDelete = deleteConfirmId === link.id;
              const removeAction = link.vercelProjectId
                ? link.hidden
                  ? link.pending
                    ? "Approve"
                    : "Show"
                  : "Hide"
                : "Delete";

              return (
                <tr
                  key={link.id}
                  onClick={() => onSelect(link)}
                  className={`group cursor-pointer transition-colors hover:bg-surface-muted/50 ${
                    link.hidden ? "opacity-60" : ""
                  }`}
                >
                  <td className="py-3.5 pl-5 pr-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${getCategoryTone(
                          link.category
                        )}`}
                      >
                        {getMonogram(link)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-ink">
                            {link.name}
                          </span>
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              statusDot[link.status || "live"]
                            }`}
                            title={link.status || "live"}
                          />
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
                        <p className="max-w-[260px] truncate text-[12px] text-ink-muted">
                          {link.description}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <span className="text-[12px] text-ink-secondary">
                      {link.category || "Utilities"}
                    </span>
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-[210px] truncate font-mono text-[11.5px] text-ink-secondary transition-colors hover:text-accent"
                      >
                        {hostname}
                      </a>
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, link)}
                        aria-label={`Copy URL for ${link.name}`}
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-muted opacity-0 transition-all hover:bg-surface-muted hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        {isCopied ? (
                          <CheckIcon className="h-3 w-3 text-status-live" />
                        ) : (
                          <CopyIcon className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {link.language && (
                        <span className="inline-flex items-center gap-1 rounded border border-hairline px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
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
                      {link.stack && link.stack[0] && (
                        <span className="text-[11.5px] text-ink-muted">
                          {link.stack[0]}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11.5px] text-ink-muted">
                    {formatMonthYear(link.pushedAt, link.updatedAt)}
                  </td>

                  <td className="whitespace-nowrap py-3.5 pl-3 pr-5 text-right">
                    {isEditMode ? (
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(link);
                          }}
                          aria-label={`Edit ${link.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-hairline text-ink-secondary transition-colors hover:border-accent/40 hover:text-accent"
                        >
                          <EditIcon />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(link.id);
                          }}
                          aria-label={`${removeAction} ${link.name}`}
                          title={
                            removeAction === "Delete"
                              ? "Delete"
                              : removeAction === "Approve"
                                ? "Approve and show publicly"
                                : `${removeAction} in the public index`
                          }
                          className={`flex h-7 items-center justify-center rounded-md border px-2 text-[10px] font-medium transition-colors ${
                            isPendingDelete
                              ? "border-red-500 bg-red-500 text-white"
                              : "border-hairline text-ink-secondary hover:border-red-400/50 hover:text-red-600"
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
                      <div className="inline-flex items-center justify-end gap-1">
                        {link.repoUrl && (
                          <a
                            href={link.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`${link.name} repository`}
                            title="GitHub repository"
                            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
                          >
                            <GitHubIcon className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Launch ${link.name}`}
                          title="Open live app"
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-hairline text-ink-secondary transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
                        >
                          <ArrowUpRightIcon className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
