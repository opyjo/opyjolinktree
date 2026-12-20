/**
 * Builds the directory from three sources, in rising order of precedence:
 *   1. Vercel projects (which apps exist, their live URL and last deploy)
 *   2. The curated registry in src/data/links.ts (names, copy, categories)
 *   3. Firestore records (edits made in the admin UI, hidden flags, extra links)
 * A Vercel project with neither a curated entry nor a stored record is new.
 * On a public site it stays hidden ("pending") until an admin approves it;
 * on a private site (newAppsVisible) it shows straight away.
 * Pure functions: no Next.js or Firebase imports.
 */

import type { AppLink, ExtraLink } from "@/data/links";
import type { AppCategory, Link } from "@/types/link";
import { canonicalUrlKey, normalizeUrl } from "@/lib/utils";
import {
  hostKey,
  hostOf,
  isDeploymentUrlFor,
  isVercelHost,
  titleFromProjectName,
  type VercelApp,
} from "@/lib/vercel-apps";
import type { SiteMeta } from "@/lib/site-meta";

/** A Firestore `links` document: its id plus whatever fields it stores. */
export type LinkDoc = { id: string } & Partial<Record<keyof Link, unknown>>;

export type DirectoryEntry = {
  link: Link;
  app?: VercelApp;
  /** True when nobody curated a name; the app's own page title may help. */
  wantsName: boolean;
  /** True when nobody curated a description. */
  wantsDescription: boolean;
};

const OVERRIDE_KEYS = [
  "name",
  "description",
  "category",
  "status",
  "language",
  "stack",
  "tag",
  "featured",
  "monogram",
  "repoUrl",
  "repoName",
  "order",
] as const;

type OverrideKey = (typeof OVERRIDE_KEYS)[number];

function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  return true;
}

function overlay(target: Link, source: Partial<Record<OverrideKey, unknown>>) {
  const writable = target as Record<string, unknown>;
  for (const key of OVERRIDE_KEYS) {
    if (hasValue(source[key])) writable[key] = source[key];
  }
}

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function pathOf(url: string): string {
  try {
    const path = new URL(normalizeUrl(url)).pathname;
    return path === "/" ? "" : path;
  } catch {
    return "";
  }
}

function isoDate(ms?: number): string | undefined {
  if (!ms || !Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Keeps a stored URL when it is on one of the project's own production
 * domains (it may carry a path such as /notes). A vercel.app URL gives way to
 * a custom domain once the project has one, and anything else (an old
 * deployment URL, a domain that moved) falls back to Vercel's production URL.
 */
function chooseUrl(app: VercelApp, storedUrl?: string): string {
  if (!storedUrl) return app.url;
  const stored = normalizeUrl(storedUrl);
  const host = hostOf(stored);
  if (app.configuredHosts.length === 0) {
    // Vercel reported no project domains, so app.url is only a best guess:
    // replace the stored URL only when it is an old one-off deployment URL.
    return isDeploymentUrlFor(host, app.projectName) ? app.url : stored;
  }
  const configured = new Set(app.configuredHosts.map(hostKey));
  if (!configured.has(hostKey(host))) return app.url;
  const appHasCustomDomain = !isVercelHost(hostOf(app.url));
  if (pathOf(stored) || !isVercelHost(host) || !appHasCustomDomain) return stored;
  return app.url;
}

/** Legacy behaviour for records with no Vercel project behind them. */
export function enrichWithRegistry(
  doc: LinkDoc,
  registry: AppLink[],
  categories: CategoryOverrides = {},
  hiddenHosts: string[] = []
): Link {
  const url = normalizeUrl(str(doc.url) || "");
  const match = registry.find(
    (entry) => canonicalUrlKey(entry.url) === canonicalUrlKey(url)
  );
  const link: Link = {
    ...(match ?? {}),
    id: doc.id,
    name: str(doc.name) || match?.name || url,
    url,
    description: str(doc.description) || match?.description || "",
    category: match?.category || categories[hostKey(hostOf(url))] || "Utilities",
    status: match?.status || "live",
    createdAt: num(doc.createdAt) ?? 0,
    updatedAt: num(doc.updatedAt) ?? 0,
    order: num(doc.order) ?? match?.order ?? 0,
  };
  overlay(link, doc);
  if (str(doc.pushedAt)) link.pushedAt = doc.pushedAt as string;
  // An explicit choice wins; otherwise links on a HIDDEN_HOSTS host are hidden.
  link.hidden =
    typeof doc.hidden === "boolean"
      ? doc.hidden
      : hiddenHosts.map(hostKey).includes(hostKey(hostOf(url)));
  return link;
}

type DocMatch = { doc: LinkDoc; rank: number };

/** Project-name or host keyed categories (see CATEGORY_OVERRIDES). */
export type CategoryOverrides = Record<string, AppCategory>;

/**
 * Pairs every Vercel project with its curated entry and stored record, and
 * returns the rest of the stored records as manual links.
 */
export function buildDirectory(
  apps: VercelApp[],
  docs: LinkDoc[],
  registry: AppLink[],
  categories: CategoryOverrides = {},
  {
    newAppsVisible = false,
    hiddenProjects = [],
    hiddenHosts = [],
    featuredProjects = [],
    extraLinks = [],
  }: {
    newAppsVisible?: boolean;
    hiddenProjects?: string[];
    hiddenHosts?: string[];
    featuredProjects?: string[];
    extraLinks?: ExtraLink[];
  } = {}
): DirectoryEntry[] {
  const featuredInCode = new Set(featuredProjects);
  const hiddenInCode = new Set(hiddenProjects);
  const appByHost = new Map<string, number>();
  apps.forEach((app, index) => {
    for (const host of app.hosts) {
      const key = hostKey(host);
      if (!appByHost.has(key)) appByHost.set(key, index);
    }
  });

  // Curated registry entry for each project.
  const registryByApp = new Map<number, AppLink>();
  for (const entry of registry) {
    let index = appByHost.get(hostKey(hostOf(entry.url)));
    if (index === undefined) {
      index = apps.findIndex(
        (app) =>
          app.projectName === entry.id ||
          (app.repoName !== undefined && app.repoName === entry.repoName)
      );
    }
    if (index !== undefined && index >= 0 && !registryByApp.has(index)) {
      registryByApp.set(index, entry);
    }
  }

  // Stored record for each project; lower rank is a stronger match.
  const docByApp = new Map<number, DocMatch>();
  const unmatched: LinkDoc[] = [];
  for (const doc of docs) {
    const docUrl = str(doc.url);
    const host = docUrl ? hostKey(hostOf(docUrl)) : "";
    let index = -1;
    let rank = 0;

    const byProjectId = apps.findIndex((a) => a.projectId === doc.vercelProjectId);
    const byDocId = apps.findIndex(
      (a, i) =>
        doc.id === `vercel-${a.projectName}` || doc.id === registryByApp.get(i)?.id
    );
    if (byProjectId >= 0) {
      [index, rank] = [byProjectId, 0];
    } else if (byDocId >= 0) {
      [index, rank] = [byDocId, 1];
    } else if (host && appByHost.has(host)) {
      [index, rank] = [appByHost.get(host) as number, 2];
    } else if (host && isVercelHost(host)) {
      // An old deployment URL such as <project>-<hash>-<team>.vercel.app.
      let best = -1;
      apps.forEach((app, i) => {
        if (
          host.startsWith(`${app.projectName}-`) &&
          (best < 0 || app.projectName.length > apps[best].projectName.length)
        ) {
          best = i;
        }
      });
      if (best >= 0) [index, rank] = [best, 3];
    }

    if (index < 0) {
      unmatched.push(doc);
      continue;
    }
    const current = docByApp.get(index);
    if (!current || rank < current.rank) docByApp.set(index, { doc, rank });
  }

  const unmatchedIds = new Set(unmatched.map((doc) => doc.id));
  const entries: DirectoryEntry[] = apps.map((app, index) => {
    const entry = registryByApp.get(index);
    const doc = docByApp.get(index)?.doc;

    let id = doc?.id ?? entry?.id ?? `vercel-${app.projectName}`;
    if (!doc && unmatchedIds.has(id)) id = `vercel-${app.projectId}`;

    const deployedAt = app.deployedAt ?? 0;
    const link: Link = {
      id,
      name: titleFromProjectName(app.projectName),
      url: app.url,
      repoUrl: app.repoUrl,
      repoName: app.repoName,
      description: app.framework
        ? `${app.framework} app deployed on Vercel.`
        : "Deployed on Vercel.",
      category: "Utilities",
      status: "live",
      stack: app.framework ? [app.framework] : [],
      pushedAt: isoDate(app.deployedAt),
      createdAt: num(doc?.createdAt) ?? deployedAt,
      updatedAt: num(doc?.updatedAt) ?? deployedAt,
      order: 1000 + index,
      vercelProjectId: app.projectId,
    };

    if (entry) {
      overlay(link, entry);
      link.pushedAt ??= entry.pushedAt;
    }
    const category = categories[app.projectName];
    if (category) link.category = category;
    if (featuredInCode.has(app.projectName)) link.featured = true;
    if (doc) {
      overlay(link, doc);
      link.pushedAt ??= str(doc.pushedAt);
    }
    link.url = chooseUrl(app, str(doc?.url));

    // An explicit choice wins. Otherwise a curated entry or a stored record
    // counts as approval, and anything else is a new project awaiting review.
    const explicitHidden = typeof doc?.hidden === "boolean" ? doc.hidden : undefined;
    // Projects listed in HIDDEN_PROJECTS start hidden but are not "new".
    if (explicitHidden === undefined && hiddenInCode.has(app.projectName)) {
      link.hidden = true;
    } else {
      const approved = newAppsVisible || Boolean(entry) || Boolean(doc);
      link.hidden = explicitHidden ?? !approved;
      if (explicitHidden === undefined && !approved) link.pending = true;
    }

    return {
      link,
      app,
      wantsName: !entry && !str(doc?.name),
      wantsDescription: !entry && !str(doc?.description),
    };
  });

  // Extra links (EXTRA_LINKS); a stored record with the same id or host
  // supplies admin edits and the hidden flag.
  const remaining = [...unmatched];
  for (const extra of extraLinks) {
    const extraHost = hostKey(hostOf(extra.url));
    const index = remaining.findIndex((d) => {
      const url = str(d.url);
      return d.id === extra.id || (url !== undefined && hostKey(hostOf(url)) === extraHost);
    });
    const doc = index >= 0 ? remaining.splice(index, 1)[0] : undefined;
    const { placeAfter, ...fields } = extra;
    const link: Link = {
      ...fields,
      url: normalizeUrl(extra.url),
      status: "live",
      createdAt: num(doc?.createdAt) ?? 0,
      updatedAt: num(doc?.updatedAt) ?? 0,
    };
    if (doc) overlay(link, doc);
    if (placeAfter && !hasValue(doc?.order)) {
      const anchor = entries.find((e) => e.app?.projectName === placeAfter);
      if (anchor) link.order = anchor.link.order + 0.001;
    }
    link.hidden = doc?.hidden === true;
    entries.push({ link, wantsName: false, wantsDescription: false });
  }

  // Records with no URL only held overrides for a project that is gone.
  for (const doc of remaining.filter((d) => str(d.url))) {
    entries.push({
      link: enrichWithRegistry(doc, registry, categories, hiddenHosts),
      wantsName: false,
      wantsDescription: false,
    });
  }

  return entries.sort((a, b) => a.link.order - b.link.order);
}

/** Fills uncurated names and descriptions from the app's own page. */
export function applySiteMeta(entry: DirectoryEntry, meta: SiteMeta): void {
  if (entry.wantsName && meta.name) entry.link.name = meta.name;
  if (entry.wantsDescription && meta.description) {
    entry.link.description = meta.description;
  }
}
