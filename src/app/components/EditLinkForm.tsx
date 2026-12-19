"use client";

import { useState, useEffect, useRef } from "react";
import { APP_CATEGORIES, type AppStatus, type Link } from "@/types/link";
import { getAuthToken } from "@/lib/firebase/auth-client";
import { CloseIcon } from "./Icons";

type EditLinkFormProps = {
  link?: Link;
  nextOrder: number;
  onClose: () => void;
  onSuccess: () => void;
};

/** Normalises a field value so unchanged fields compare equal. */
function comparable(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).join(",");
  if (typeof value === "boolean") return value ? "true" : "";
  return String(value).trim();
}

export default function EditLinkForm({
  link,
  nextOrder,
  onClose,
  onSuccess,
}: EditLinkFormProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Products");
  const [status, setStatus] = useState<AppStatus>("live");
  const [language, setLanguage] = useState("TypeScript");
  const [stackInput, setStackInput] = useState("");
  const [tag, setTag] = useState("");
  const [monogram, setMonogram] = useState("");
  const [pushedAt, setPushedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [order, setOrder] = useState(nextOrder);
  const [featured, setFeatured] = useState(false);
  const [hidden, setHidden] = useState(false);
  const isVercelApp = Boolean(link?.vercelProjectId);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (link) {
      setName(link.name);
      setUrl(link.url);
      setRepoUrl(link.repoUrl || "");
      setDescription(link.description);
      setCategory(link.category || "Products");
      setStatus(link.status || "live");
      setLanguage(link.language || "");
      setStackInput((link.stack || []).join(", "));
      setTag(link.tag || "");
      setMonogram(link.monogram || "");
      setPushedAt(link.pushedAt || new Date().toISOString().slice(0, 10));
      setOrder(link.order ?? 0);
      setFeatured(Boolean(link.featured));
      setHidden(Boolean(link.hidden));
    }
  }, [link]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      const stack = stackInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload: Record<string, unknown> = {
        name,
        url,
        repoUrl: repoUrl || undefined,
        description,
        category,
        status,
        language,
        stack,
        tag: tag || undefined,
        monogram: monogram || undefined,
        pushedAt: pushedAt || undefined,
        order,
        featured,
        hidden,
      };

      let body: Record<string, unknown> = payload;
      if (link) {
        // Send only what changed, so fields left alone keep following
        // Vercel and the curated registry.
        const changes: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(payload)) {
          if (key === "pushedAt" && isVercelApp) continue;
          const before = (link as Record<string, unknown>)[key];
          if (comparable(value) !== comparable(before)) changes[key] = value ?? "";
        }
        if (Object.keys(changes).length === 0) {
          onClose();
          return;
        }
        body = { ...changes, id: link.id, vercelProjectId: link.vercelProjectId };
        // Saving a synced app records the hide choice, so editing a new
        // (pending) app never publishes it by accident.
        if (isVercelApp) body.hidden = hidden;
      }

      const method = link ? "PUT" : "POST";

      const response = await fetch("/api/links", {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save application");
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const inputClasses =
    "w-full rounded-lg border border-hairline bg-surface-muted/45 px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent/60 focus:bg-surface focus:outline-none";

  const labelClasses =
    "mb-1 block font-mono text-[10.5px] uppercase tracking-wider text-ink-muted";

  return (
    <div
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-form-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-hairline bg-surface p-6 shadow-overlay sm:rounded-2xl animate-scale-in">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2
              id="edit-form-title"
              className="font-display text-xl font-medium text-ink"
            >
              {link ? "Edit application" : "Add application"}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              {isVercelApp
                ? "Synced from Vercel. Fields you change here override the synced values."
                : "Update metadata in the source-of-truth registry."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className={labelClasses}>App Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Adaptive Engine"
                className={inputClasses}
              />
            </div>
            <div>
              <label className={labelClasses}>Monogram</label>
              <input
                type="text"
                maxLength={2}
                value={monogram}
                onChange={(e) => setMonogram(e.target.value.toUpperCase())}
                placeholder="AE"
                className={`${inputClasses} font-mono uppercase`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClasses}>
                {isVercelApp ? "Live URL (project domain) *" : "Live Vercel URL *"}
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                placeholder="https://app.vercel.app"
                className={`${inputClasses} font-mono text-xs`}
              />
            </div>
            <div>
              <label className={labelClasses}>GitHub Repo URL</label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/opyjo/repo"
                className={`${inputClasses} font-mono text-xs`}
              />
            </div>
          </div>

          <div>
            <label className={labelClasses}>Description *</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={2}
              placeholder="Concise summary of what this application does"
              className={`${inputClasses} resize-none`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClasses}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClasses}
              >
                {APP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClasses}>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AppStatus)}
                className={inputClasses}
              >
                <option value="live">Live</option>
                <option value="internal">Internal</option>
                <option value="legacy">Archive</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={labelClasses}>Language</label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="TypeScript"
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label className={labelClasses}>Stack (comma separated)</label>
            <input
              type="text"
              value={stackInput}
              onChange={(e) => setStackInput(e.target.value)}
              placeholder="Next.js, Supabase, Tailwind CSS"
              className={inputClasses}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClasses}>Label</label>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="flagship"
                className={inputClasses}
              />
            </div>
            <div>
              <label className={labelClasses}>Updated</label>
              <input
                type="date"
                value={pushedAt}
                onChange={(e) => setPushedAt(e.target.value)}
                disabled={isVercelApp}
                title={isVercelApp ? "Last production deploy, synced from Vercel" : undefined}
                className={`${inputClasses} font-mono text-xs disabled:opacity-60`}
              />
            </div>
            <div>
              <label className={labelClasses}>Order</label>
              <input
                type="number"
                value={order}
                onChange={(e) => setOrder(parseInt(e.target.value, 10) || 0)}
                className={`${inputClasses} font-mono text-xs`}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-hairline bg-surface-muted/40 px-3 py-2.5 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#d94826]"
            />
            <span>Pin to Flagships spotlight row</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-hairline bg-surface-muted/40 px-3 py-2.5 text-xs font-medium text-ink-secondary">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
              className="h-4 w-4 accent-[#d94826]"
            />
            <span>
              {link?.pending
                ? "Hide from the public index (new app, not yet approved)"
                : "Hide from the public index"}
            </span>
          </label>

          {error && (
            <div className="rounded-lg border border-red-400/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-lg border border-hairline bg-surface py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {loading ? "Saving…" : link ? "Save changes" : "Add application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
