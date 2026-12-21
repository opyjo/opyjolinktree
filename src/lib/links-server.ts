import { adminDb } from "@/lib/firebase/adminApp";
import {
  appLinks,
  CATEGORY_OVERRIDES,
  EXTRA_LINKS,
  FEATURED_PROJECTS,
  getDefaultLinks,
  HIDDEN_HOSTS,
  HIDDEN_PROJECTS,
} from "@/data/links";
import { canonicalUrlKey } from "@/lib/utils";
import {
  applySiteMeta,
  buildDirectory,
  enrichWithRegistry,
  type DirectoryEntry,
  type LinkDoc,
} from "@/lib/links-merge";
import { loadSiteMeta, loadVercelApps } from "@/lib/vercel-server";
import { isSitePrivate, siteMetaUrls } from "@/lib/vercel-apps";
import type { SiteMeta } from "@/lib/site-meta";
import type { Link, LinksSource } from "@/types/link";

export type { LinksSource };

export type LinksLoadResult = {
  links: Link[];
  /** "vercel" when the list comes from the Vercel API (auto-sync is on). */
  source: LinksSource;
  /** Registry apps not yet copied into Firestore (only without Vercel sync). */
  missingFromFirestore: number;
  hiddenCount: number;
};

type DocsResult =
  | { status: "ok"; docs: LinkDoc[] }
  | { status: "unconfigured" | "error"; docs: [] };

async function loadFirestoreDocs(): Promise<DocsResult> {
  if (!adminDb) return { status: "unconfigured", docs: [] };
  try {
    // No orderBy: Firestore would skip records that have no `order` field.
    const snapshot = await adminDb.collection("links").get();
    return {
      status: "ok",
      docs: snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as LinkDoc),
    };
  } catch (error) {
    console.error("Error loading links from Firestore:", error);
    return { status: "error", docs: [] };
  }
}

/**
 * The first useful title/description among the app's addresses. Each address
 * is cached on its own, so a domain that doesn't answer yet (or at all) is
 * tried once a day while an older domain fills in.
 */
async function firstSiteMeta(entry: DirectoryEntry): Promise<SiteMeta> {
  if (!entry.app) return {};
  for (const url of siteMetaUrls(entry.app, entry.link.url)) {
    const meta = await loadSiteMeta(url);
    if (meta.name || meta.description) return meta;
  }
  return {};
}

function finish(
  links: Link[],
  source: LinksSource,
  missingFromFirestore: number,
  includeHidden: boolean
): LinksLoadResult {
  const hiddenCount = links.filter((link) => link.hidden).length;
  return {
    links: includeHidden ? links : links.filter((link) => !link.hidden),
    source,
    missingFromFirestore,
    hiddenCount,
  };
}

/**
 * Loads the directory. With VERCEL_API_TOKEN set, every Vercel project with a
 * production URL is listed and Firestore only adds edits, hidden flags and
 * extra links. Without it, the list comes from Firestore, or from the static
 * registry when Firestore is empty or unavailable.
 */
export async function loadLinksFromServer({
  includeHidden = false,
}: { includeHidden?: boolean } = {}): Promise<LinksLoadResult> {
  const [apps, firestore] = await Promise.all([loadVercelApps(), loadFirestoreDocs()]);

  if (apps && apps.length > 0) {
    // On a private site (Vercel login on every deployment) nobody else can see
    // the list, so new projects show without waiting for approval.
    const newAppsVisible = isSitePrivate(apps, process.env.VERCEL_PROJECT_PRODUCTION_URL);
    const entries = buildDirectory(apps, firestore.docs, appLinks, CATEGORY_OVERRIDES, {
      newAppsVisible,
      hiddenProjects: HIDDEN_PROJECTS,
      hiddenHosts: HIDDEN_HOSTS,
      featuredProjects: FEATURED_PROJECTS,
      extraLinks: EXTRA_LINKS,
    });
    await Promise.all(
      entries
        .filter((entry) => entry.app && (entry.wantsName || entry.wantsDescription))
        .map(async (entry) => applySiteMeta(entry, await firstSiteMeta(entry)))
    );
    return finish(
      entries.map((entry) => entry.link),
      "vercel",
      0,
      includeHidden
    );
  }

  if (firestore.status !== "ok" || firestore.docs.length === 0) {
    const missing =
      firestore.status === "ok" && firestore.docs.length === 0 ? appLinks.length : 0;
    return finish(getDefaultLinks(), "registry", missing, includeHidden);
  }

  const links = firestore.docs
    .filter((doc) => typeof doc.url === "string" && doc.url.trim())
    .map((doc) => enrichWithRegistry(doc, appLinks, CATEGORY_OVERRIDES, HIDDEN_HOSTS))
    .sort((a, b) => a.order - b.order);
  const existingKeys = new Set(links.map((link) => canonicalUrlKey(link.url)));
  const missing = appLinks.filter(
    (app) => !existingKeys.has(canonicalUrlKey(app.url))
  ).length;

  return finish(links, "firestore", missing, includeHidden);
}
