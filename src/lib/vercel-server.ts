// Server-only: reads VERCEL_API_TOKEN. Import from API routes and server components.
import { unstable_cache } from "next/cache";
import {
  applyProjectDomains,
  toVercelApp,
  type RawProjectDomain,
  type RawVercelProject,
  type VercelApp,
} from "@/lib/vercel-apps";
import { fetchSiteMeta, type SiteMeta } from "@/lib/site-meta";

const VERCEL_API = "https://api.vercel.com";
const MAX_PAGES = 10;
/** How many project-domain requests run at once. */
const DOMAIN_CONCURRENCY = 8;

export const VERCEL_PROJECTS_TAG = "vercel-projects";
export const SITE_META_TAG = "vercel-site-meta";

/** New Vercel projects show up within this many seconds. */
const PROJECTS_REVALIDATE_SECONDS = 300;
const SITE_META_REVALIDATE_SECONDS = 60 * 60 * 24;

export function isVercelSyncConfigured(): boolean {
  return Boolean(process.env.VERCEL_API_TOKEN);
}

/**
 * A project's domains (Settings → Domains). Returns null on any failure so
 * the caller keeps the project-list data for that project.
 */
async function fetchProjectDomains(
  projectId: string,
  token: string,
  teamId?: string
): Promise<RawProjectDomain[] | null> {
  const params = new URLSearchParams({ limit: "100" });
  if (teamId) params.set("teamId", teamId);
  try {
    const res = await fetch(
      `${VERCEL_API}/v9/projects/${encodeURIComponent(projectId)}/domains?${params}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" }
    );
    if (!res.ok) return null;
    const body = await res.json();
    return Array.isArray(body?.domains) ? body.domains : null;
  } catch {
    return null;
  }
}

async function withProjectDomains(
  projects: RawVercelProject[],
  token: string,
  teamId?: string
): Promise<RawVercelProject[]> {
  const result = [...projects];
  let next = 0;
  async function worker() {
    while (next < result.length) {
      const index = next++;
      const domains = await fetchProjectDomains(result[index].id, token, teamId);
      if (domains && domains.length > 0) {
        result[index] = applyProjectDomains(result[index], domains);
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(DOMAIN_CONCURRENCY, result.length) }, worker)
  );
  return result;
}

async function fetchVercelApps(): Promise<VercelApp[]> {
  const token = process.env.VERCEL_API_TOKEN;
  if (!token) throw new Error("VERCEL_API_TOKEN is not set");
  const teamId = process.env.VERCEL_TEAM_ID;

  const allProjects: RawVercelProject[] = [];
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
    allProjects.push(...projects);

    const next = Array.isArray(body) ? null : body?.pagination?.next;
    if (next === null || next === undefined || projects.length === 0) break;
    from = String(next);
  }

  const projects = await withProjectDomains(allProjects, token, teamId);
  return projects
    .map((project) => toVercelApp(project))
    .filter((app): app is VercelApp => app !== null);
}

const getCachedVercelApps = unstable_cache(fetchVercelApps, ["vercel-apps-v3"], {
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
