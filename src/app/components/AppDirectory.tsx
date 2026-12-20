"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { APP_CATEGORIES, type Link, type LinksSource } from "@/types/link";
import { PROFILE } from "@/data/links";
import { useAuth } from "@/lib/context/AuthContext";
import { getAuthToken } from "@/lib/firebase/auth-client";
import {
  copyToClipboard,
  formatMonthYear,
  getSortTimestamp,
  hasCustomDomain,
} from "@/lib/utils";
import LinkCard from "./LinkCard";
import AppIndexTable from "./AppIndexTable";
import AppDetailDrawer from "./AppDetailDrawer";
import CommandPalette from "./CommandPalette";
import EditLinkForm from "./EditLinkForm";
import ThemeToggle, { toggleDocumentTheme } from "./ThemeToggle";
import AuthButton from "./AuthButton";
import { BrandLogo, BrandMark } from "./BrandLogo";
import {
  ArrowUpRightIcon,
  CheckIcon,
  CopyIcon,
  GitHubIcon,
  GridIcon,
  ListIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  VercelMark,
} from "./Icons";

type SortMode = "recent" | "featured" | "domain" | "alpha" | "category";
type ViewMode = "grid" | "table";

type AppDirectoryProps = {
  initialLinks: Link[];
  initialSource: LinksSource;
  initialMissingCount: number;
  initialHiddenCount: number;
};

const SOURCE_LABELS: Record<LinksSource, string> = {
  vercel: "Vercel API (auto-sync)",
  firestore: "Firestore",
  registry: "Static Registry",
};

export default function AppDirectory({
  initialLinks,
  initialSource,
  initialMissingCount,
  initialHiddenCount,
}: AppDirectoryProps) {
  const { isAdmin } = useAuth();
  const [links, setLinks] = useState<Link[]>(initialLinks);
  const [dataSource, setDataSource] = useState(initialSource);
  const [missingCount, setMissingCount] = useState(initialMissingCount);
  const [hiddenCount, setHiddenCount] = useState(initialHiddenCount);

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const [activeApp, setActiveApp] = useState<Link | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);

  const [isEditMode, setIsEditMode] = useState(false);
  const [editingLink, setEditingLink] = useState<Link | undefined>(undefined);
  const [showForm, setShowForm] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState(false);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  };

  // Global keyboard shortcuts: Cmd/Ctrl+K or '/' opens command palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === "/" && !isTyping && !commandOpen && !showForm && !activeApp) {
        e.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, showForm, activeApp]);

  // Admins also receive apps that are hidden from the public index.
  const fetchLinks = useCallback(async () => {
    try {
      const token = isAdmin ? await getAuthToken() : null;
      const response = await fetch(
        token ? "/api/links?includeHidden=1" : "/api/links",
        {
          cache: "no-store",
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }
      );
      if (!response.ok) return;
      const sourceHeader = response.headers.get("X-Links-Source");
      const missingHeader = response.headers.get("X-Links-Missing");
      const hiddenHeader = response.headers.get("X-Links-Hidden");
      const data: Link[] = await response.json();
      setLinks(data);
      if (
        sourceHeader === "vercel" ||
        sourceHeader === "firestore" ||
        sourceHeader === "registry"
      ) {
        setDataSource(sourceHeader);
      }
      if (missingHeader !== null) {
        setMissingCount(Number(missingHeader) || 0);
      }
      if (hiddenHeader !== null) {
        setHiddenCount(Number(hiddenHeader) || 0);
      }
    } catch (error) {
      console.error("Failed to refresh applications:", error);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) fetchLinks();
  }, [isAdmin, fetchLinks]);

  const handleRefreshVercel = async () => {
    setRefreshing(true);
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/links/refresh", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Refresh failed");
      await fetchLinks();
      showToast("Refreshed from Vercel");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to refresh");
    } finally {
      setRefreshing(false);
    }
  };

  // Vercel apps can't be deleted here (they come back on the next sync), so
  // the remove action hides or shows them instead.
  const handleToggleHidden = async (link: Link) => {
    const hidden = !link.hidden;
    setLinks((prev) =>
      prev.map((l) =>
        l.id === link.id ? { ...l, hidden, pending: false } : l
      )
    );
    setHiddenCount((count) => Math.max(0, count + (hidden ? 1 : -1)));
    if (activeApp?.id === link.id) {
      setActiveApp({ ...link, hidden, pending: false });
    }
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/links", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: link.id,
          vercelProjectId: link.vercelProjectId,
          hidden,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Update failed");
      }
      showToast(
        hidden
          ? `${link.name} is hidden from the public index`
          : link.pending
            ? `${link.name} is approved and now public`
            : `${link.name} is visible again`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update");
      await fetchLinks();
    }
  };

  const handleSyncRegistry = async () => {
    setSyncing(true);
    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/links/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed");
      await fetchLinks();
      showToast(
        data.added > 0
          ? `Synced ${data.added} Vercel app${data.added === 1 ? "" : "s"} to Firestore`
          : "All registry apps are already in Firestore"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to sync registry");
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async (linkId: string) => {
    const target = links.find((l) => l.id === linkId);
    if (target?.vercelProjectId) {
      await handleToggleHidden(target);
      return;
    }

    if (deleteConfirmId !== linkId) {
      setDeleteConfirmId(linkId);
      setTimeout(() => {
        setDeleteConfirmId((prev) => (prev === linkId ? null : prev));
      }, 3000);
      return;
    }

    try {
      const token = await getAuthToken();
      if (!token) throw new Error("Not authenticated");

      setLinks((prev) => prev.filter((l) => l.id !== linkId));
      setDeleteConfirmId(null);
      if (activeApp?.id === linkId) setActiveApp(null);

      const res = await fetch(`/api/links?id=${encodeURIComponent(linkId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        await fetchLinks();
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      showToast("Application removed");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete");
      await fetchLinks();
    }
  };

  const handleCopyDirectoryUrl = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://opyjolinktree.vercel.app";
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedIndex(true);
      showToast("Directory URL copied");
      setTimeout(() => setCopiedIndex(false), 1800);
    }
  };

  const visibleLinks = useMemo(
    () => links.filter((app) => !app.hidden),
    [links]
  );
  const pendingCount = useMemo(
    () => links.filter((app) => app.pending).length,
    [links]
  );

  // Derived registry statistics (public apps only)
  const stats = useMemo(() => {
    const categoryCounts = new Map<string, number>();
    let tsCount = 0;
    let jsCount = 0;
    let latestTs = 0;
    let latestIso: string | undefined;

    for (const app of visibleLinks) {
      const cat = app.category || "Utilities";
      categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
      if (app.language === "TypeScript") tsCount += 1;
      if (app.language === "JavaScript") jsCount += 1;
      const ts = getSortTimestamp(app);
      if (ts > latestTs) {
        latestTs = ts;
        latestIso = app.pushedAt;
      }
    }

    return {
      total: visibleLinks.length,
      categoriesCount: categoryCounts.size,
      categoryCounts,
      tsCount,
      jsCount,
      latestDate: formatMonthYear(latestIso, latestTs),
    };
  }, [visibleLinks]);

  const categories = useMemo(() => {
    const present = Array.from(stats.categoryCounts.keys());
    const ordered = APP_CATEGORIES.filter((c) => present.includes(c));
    const extras = present.filter(
      (c) => !APP_CATEGORIES.includes(c as (typeof APP_CATEGORIES)[number])
    );
    return ["All", ...ordered, ...extras];
  }, [stats.categoryCounts]);

  const featuredApps = useMemo(() => {
    return visibleLinks.filter((app) => app.featured).slice(0, 4);
  }, [visibleLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = links.filter((app) => {
      if (
        selectedCategory !== "All" &&
        (app.category || "Utilities") !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        app.name,
        app.repoName,
        app.description,
        app.category,
        app.url,
        app.language,
        app.tag,
        ...(app.stack || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...list];
    switch (sortMode) {
      case "recent":
        sorted.sort((a, b) => getSortTimestamp(b) - getSortTimestamp(a));
        break;
      case "featured":
        sorted.sort((a, b) => {
          const favDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
          if (favDiff !== 0) return favDiff;
          return getSortTimestamp(b) - getSortTimestamp(a);
        });
        break;
      case "domain":
        // Apps on their own domain first, then vercel.app addresses.
        sorted.sort((a, b) => {
          const domainDiff =
            Number(hasCustomDomain(b.url)) - Number(hasCustomDomain(a.url));
          if (domainDiff !== 0) return domainDiff;
          return getSortTimestamp(b) - getSortTimestamp(a);
        });
        break;
      case "alpha":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "category":
        sorted.sort((a, b) => {
          const catDiff = (a.category || "").localeCompare(b.category || "");
          if (catDiff !== 0) return catDiff;
          return a.name.localeCompare(b.name);
        });
        break;
    }
    return sorted;
  }, [links, selectedCategory, searchQuery, sortMode]);

  const isFiltering =
    selectedCategory !== "All" || searchQuery.trim().length > 0;
  const showSpotlight = !isFiltering && !isEditMode && featuredApps.length > 0;

  return (
    <div className="min-h-screen editorial-surface">
      {/* Sticky Top Utility Bar */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          {/* Brand Logo */}
          <a
            href="#top"
            aria-label="Opyjo Index home"
            className="transition-opacity hover:opacity-80"
          >
            <BrandLogo />
          </a>

          {/* Center Search Trigger */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden h-8 w-full max-w-sm items-center justify-between gap-2 rounded-lg border border-hairline bg-surface px-3 text-xs text-ink-muted transition-colors hover:border-hairline-strong hover:text-ink-secondary md:flex"
          >
            <span className="flex items-center gap-2">
              <SearchIcon className="h-3.5 w-3.5" />
              <span>Search {stats.total} Vercel apps…</span>
            </span>
            <kbd className="rounded border border-hairline bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
              ⌘K
            </kbd>
          </button>

          {/* Right Utilities */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search applications"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink md:hidden"
            >
              <SearchIcon className="h-4 w-4" />
            </button>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
              title="github.com/opyjo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
            >
              <GitHubIcon className="h-4 w-4" />
            </a>

            <ThemeToggle />
            <AuthButton />
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-5 pb-20 pt-10 md:px-8 md:pt-14">
        {/* Editorial Hero + Registry Ledger Strip */}
        <section className="grid grid-cols-1 items-end gap-8 border-b border-hairline pb-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              <VercelMark className="h-2.5 w-2.5 text-ink" />
              <span>Application Registry · {PROFILE.location}</span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-ink sm:text-5xl">
              Every live app,{" "}
              <span className="italic text-accent">one source of truth.</span>
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-secondary">
              {PROFILE.bio}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <a
                href={PROFILE.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-xs font-medium text-canvas transition-opacity hover:opacity-90"
              >
                <span>OpyjoDigital</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-surface-muted/60"
              >
                <GitHubIcon className="h-3.5 w-3.5" />
                <span>@{PROFILE.handle}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyDirectoryUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
              >
                {copiedIndex ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-status-live" />
                    <span className="text-status-live">Copied link</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>Share index</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Crisp Architectural Summary Ledger */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-hairline bg-surface">
              <div className="grid grid-cols-2 divide-x divide-y divide-hairline">
                <div className="p-4 sm:p-5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Hosted on Vercel
                  </div>
                  <div className="mt-1.5 font-display text-3xl font-medium tracking-tight text-ink">
                    {stats.total}
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Categories
                  </div>
                  <div className="mt-1.5 font-display text-3xl font-medium tracking-tight text-ink">
                    {stats.categoriesCount}
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Languages
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="font-mono text-sm font-semibold text-ink">
                      {stats.tsCount} TS
                    </span>
                    <span className="font-mono text-xs text-ink-muted">
                      / {stats.jsCount} JS
                    </span>
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Latest Push
                  </div>
                  <div className="mt-1.5 font-mono text-sm font-semibold text-ink">
                    {stats.latestDate}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Admin Toolbar */}
        {isAdmin && (
          <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/25 bg-accent-soft/50 px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">Admin workspace</span>
              <span className="hidden text-ink-secondary sm:inline">
                · Source:{" "}
                <span className="font-mono">{SOURCE_LABELS[dataSource]}</span>
                {pendingCount > 0 && (
                  <>
                    {" · "}
                    <span className="font-medium text-accent">
                      {pendingCount} new awaiting approval
                    </span>
                  </>
                )}
                {hiddenCount - pendingCount > 0 && (
                  <> · {hiddenCount - pendingCount} hidden</>
                )}
                {dataSource !== "vercel" && (
                  <> · Set VERCEL_API_TOKEN to list every Vercel project</>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dataSource === "vercel" && (
                <button
                  type="button"
                  onClick={handleRefreshVercel}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-surface px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-50"
                >
                  <RefreshIcon className={refreshing ? "animate-spin" : ""} />
                  <span>{refreshing ? "Refreshing…" : "Refresh from Vercel"}</span>
                </button>
              )}
              {dataSource !== "vercel" && missingCount > 0 && (
                <button
                  type="button"
                  onClick={handleSyncRegistry}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/40 bg-surface px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-50"
                >
                  <RefreshIcon className={syncing ? "animate-spin" : ""} />
                  <span>
                    {syncing
                      ? "Syncing…"
                      : `Sync ${missingCount} Vercel app${missingCount === 1 ? "" : "s"}`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditMode((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isEditMode
                    ? "border-ink bg-ink text-canvas"
                    : "border-hairline bg-surface text-ink hover:border-hairline-strong"
                }`}
              >
                {isEditMode ? "Done editing" : "Edit mode"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingLink(undefined);
                  setShowForm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>Add app</span>
              </button>
            </div>
          </section>
        )}

        {/* Flagships Spotlight Section */}
        {showSpotlight && (
          <section className="mt-10" aria-labelledby="flagships-heading">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2
                  id="flagships-heading"
                  className="font-mono text-[11px] font-medium uppercase tracking-widest text-ink-muted"
                >
                  Flagships
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Highlighted products and active builds leading the ecosystem.
                </p>
              </div>
              <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
                {featuredApps.length} pinned
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {featuredApps.map((app) => (
                <LinkCard
                  key={`spot-${app.id}`}
                  link={app}
                  variant="spotlight"
                  isEditMode={false}
                  onSelect={() => setActiveApp(app)}
                  onCopied={() => showToast(`Copied ${app.name} URL`)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Directory Controls */}
        <section className="mt-12" aria-labelledby="directory-heading">
          <div className="mb-5 flex flex-col gap-4 border-b border-hairline pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2
                id="directory-heading"
                className="font-mono text-[11px] font-medium uppercase tracking-widest text-ink-muted"
              >
                Complete Directory
              </h2>
            </div>

            {/* Search, Sort & View Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-none">
                <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by name, stack…"
                  aria-label="Filter applications"
                  className="h-8 w-full rounded-lg border border-hairline bg-surface pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted transition-colors focus:border-accent/60 focus:outline-none"
                />
              </div>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort applications"
                className="h-8 rounded-lg border border-hairline bg-surface px-2.5 text-xs text-ink-secondary transition-colors hover:border-hairline-strong focus:border-accent/60 focus:outline-none"
              >
                <option value="recent">Recently updated</option>
                <option value="featured">Featured first</option>
                <option value="domain">Own domain first</option>
                <option value="alpha">Name (A–Z)</option>
                <option value="category">Category</option>
              </select>

              <div
                className="inline-flex h-8 items-center rounded-lg border border-hairline bg-surface p-0.5"
                role="group"
                aria-label="View mode"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  className={`flex h-full w-7 items-center justify-center rounded-md transition-colors ${
                    viewMode === "grid"
                      ? "bg-surface-muted text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <GridIcon className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Index table view"
                  aria-pressed={viewMode === "table"}
                  className={`flex h-full w-7 items-center justify-center rounded-md transition-colors ${
                    viewMode === "table"
                      ? "bg-surface-muted text-ink"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <ListIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="mb-6 flex items-center justify-between gap-4">
            <nav
              aria-label="Application categories"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              {categories.map((cat) => {
                const count =
                  cat === "All"
                    ? stats.total
                    : stats.categoryCounts.get(cat) || 0;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-ink bg-ink text-canvas"
                        : "border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        active ? "text-canvas/70" : "text-ink-muted"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            {isFiltering && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="hidden shrink-0 font-mono text-[11px] text-accent underline-offset-4 hover:underline sm:inline"
              >
                Clear filters
              </button>
            )}
          </div>

          {/* Active Results */}
          {filteredLinks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-hairline-strong bg-surface/50 px-6 py-16 text-center">
              <p className="text-sm font-medium text-ink">
                No matching applications found
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Try broadening your search or switching back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="mt-4 rounded-lg border border-hairline bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-hairline-strong"
              >
                Reset view
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredLinks.map((app) => (
                <LinkCard
                  key={app.id}
                  link={app}
                  isEditMode={isEditMode && isAdmin}
                  isPendingDelete={deleteConfirmId === app.id}
                  onSelect={() => setActiveApp(app)}
                  onEdit={() => {
                    setEditingLink(app);
                    setShowForm(true);
                  }}
                  onDelete={() => handleDelete(app.id)}
                  onCopied={() => showToast(`Copied ${app.name} URL`)}
                />
              ))}
            </div>
          ) : (
            <AppIndexTable
              links={filteredLinks}
              isEditMode={isEditMode && isAdmin}
              deleteConfirmId={deleteConfirmId}
              onSelect={(app) => setActiveApp(app)}
              onEdit={(app) => {
                setEditingLink(app);
                setShowForm(true);
              }}
              onDelete={handleDelete}
              onCopied={() => showToast("URL copied to clipboard")}
            />
          )}
        </section>
      </main>

      {/* Minimal Architectural Footer */}
      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-ink-muted sm:flex-row sm:items-center md:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 font-medium text-ink-secondary">
              <BrandMark className="h-4 w-4" />
              {PROFILE.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {stats.total} apps deployed on Vercel
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Press ⌘K to jump</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              GitHub
            </a>
            <a
              href={PROFILE.portfolioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              Portfolio
            </a>
            <a
              href={PROFILE.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              OpyjoDigital
            </a>
          </div>
        </div>
      </footer>

      {/* App Detail Slide-Over Drawer */}
      <AppDetailDrawer
        link={activeApp}
        isAdmin={isAdmin}
        onClose={() => setActiveApp(null)}
        onEdit={(app) => {
          setActiveApp(null);
          setEditingLink(app);
          setShowForm(true);
        }}
        onDelete={handleDelete}
        isPendingDelete={activeApp ? deleteConfirmId === activeApp.id : false}
        onCopied={() => showToast("Copied production URL")}
      />

      {/* Command Palette */}
      <CommandPalette
        open={commandOpen}
        links={visibleLinks}
        onClose={() => setCommandOpen(false)}
        onSelectApp={(app) => setActiveApp(app)}
        onSetView={setViewMode}
        onToggleTheme={() => {
          const next = toggleDocumentTheme();
          showToast(`Switched to ${next} mode`);
        }}
        onCopyDirectoryUrl={handleCopyDirectoryUrl}
      />

      {/* Add / Edit Modal */}
      {showForm && (
        <EditLinkForm
          link={editingLink}
          nextOrder={links.length}
          onClose={() => {
            setShowForm(false);
            setEditingLink(undefined);
          }}
          onSuccess={() => {
            fetchLinks();
            showToast(editingLink ? "Application updated" : "Application added");
          }}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-hairline bg-ink px-3.5 py-2 text-xs font-medium text-canvas shadow-overlay animate-rise-in"
        >
          <CheckIcon className="h-3.5 w-3.5 text-accent" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
