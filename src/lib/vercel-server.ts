// Server-only: reads VERCEL_API_TOKEN. Import from API routes and server components.
import { unstable_cache } from "next/cache";
import { toVercelApp, type RawVercelProject, type VercelApp } from "@/lib/vercel-apps";
import { fetchSiteMeta, type SiteMeta } from "@/lib/site-meta";

const VERCEL_API = "https://api.vercel.com";
const MAX_PAGES = 10;

export const VERCEL_PROJECTS_TAG = "vercel-projects";
export const SITE_META_TAG = "vercel-site-meta";

/** New Vercel projects show up within this many seconds. */
const PROJECTS_REVALIDATE_SECONDS = 300;
const SITE_META_REVALIDATE_SECONDS = 60 * 60 * 24;

export function isVercelSyncConfigured(): boolean {
  return Boolean(process.env.VERCEL_API_TOKEN);
}

async function fetchVercelApps(): Promise<VercelApp[]> {
  const token = process.env.VERCEL_API_TOKEN;
  if (!token) throw new Error("VERCEL_API_TOKEN is not set");
  const teamId = process.env.VERCEL_TEAM_ID;

  const apps: VercelApp[] = [];
  let from: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const params = new URLSearchParams({ limit: "100" });
    if (teamId) params.set("teamId", teamId);
    if (from) params.set("from", from);

    const res = await fetch(`${VERCEL_API}/v10/projects?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Vercel API returned ${res.status} for the project list`);
    }

    const body = await res.json();
    const projects: RawVercelProject[] = Array.isArray(body)
      ? body
      : body?.projects ?? [];
    for (const project of projects) {
      const app = toVercelApp(project);
      if (app) apps.push(app);
    }

    const next = Array.isArray(body) ? null : body?.pagination?.next;
    if (next === null || next === undefined || projects.length === 0) break;
    from = String(next);
  }

  return apps;
}

const getCachedVercelApps = unstable_cache(fetchVercelApps, ["vercel-apps-v1"], {
  revalidate: PROJECTS_REVALIDATE_SECONDS,
  tags: [VERCEL_PROJECTS_TAG],
});

/**
 * Every Vercel project that has a production URL, cached for a few minutes.
 * Returns null when sync is not configured or the API call fails, so callers
 * can fall back to Firestore and the static registry.
 */
export async function loadVercelApps(): Promise<VercelApp[] | null> {
  if (!isVercelSyncConfigured()) return null;
  try {
    return await getCachedVercelApps();
  } catch (error) {
    console.error("Could not load projects from the Vercel API:", error);
    return null;
  }
}

/** An app's own page title and description, cached for a day per URL. */
export function loadSiteMeta(url: string): Promise<SiteMeta> {
  return unstable_cache(() => fetchSiteMeta(url), ["site-meta-v1", url], {
    revalidate: SITE_META_REVALIDATE_SECONDS,
    tags: [SITE_META_TAG],
  })();
}
