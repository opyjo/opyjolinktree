/**
 * Pure helpers for turning Vercel REST API project objects into the
 * directory's app records. No Next.js imports here, so the logic can be
 * exercised directly in scripts and tests.
 */

/** The subset of a `GET /v10/projects` project object that the index reads. */
export type RawVercelProject = {
  id: string;
  name: string;
  framework?: string | null;
  /** Domains configured on the project (Settings → Domains). */
  alias?: Array<{
    domain?: string;
    target?: string | null;
    redirect?: string | null;
    gitBranch?: string | null;
  }>;
  link?: { type?: string; org?: string; repo?: string } | null;
  targets?: Record<
    string,
    {
      alias?: string[];
      /** Team-scoped aliases Vercel adds itself; often behind Vercel login. */
      automaticAliases?: string[];
      createdAt?: number;
      readyState?: string;
    } | null
  >;
  latestDeployments?: Array<{
    target?: string | null;
    createdAt?: number;
  }>;
  ssoProtection?: { deploymentType?: string | null } | null;
  passwordProtection?: { deploymentType?: string | null } | null;
  updatedAt?: number;
};

export type VercelApp = {
  projectId: string;
  projectName: string;
  /** Public production URL: the shortest custom domain, else the shortest vercel.app domain. */
  url: string;
  /** Production domains configured on the project. */
  configuredHosts: string[];
  /** Every host known to point at this project, used to match existing records. */
  hosts: string[];
  framework?: string;
  repoName?: string;
  repoUrl?: string;
  /** When the current production deployment was created (ms since epoch). */
  deployedAt?: number;
  /** True when every deployment, production included, needs a login or password. */
  fullyProtected?: boolean;
};

const FRAMEWORK_LABELS: Record<string, string> = {
  nextjs: "Next.js",
  vite: "Vite",
  "create-react-app": "Create React App",
  remix: "Remix",
  astro: "Astro",
  sveltekit: "SvelteKit",
  "sveltekit-1": "SvelteKit",
  svelte: "Svelte",
  nuxtjs: "Nuxt",
  vue: "Vue",
  gatsby: "Gatsby",
  angular: "Angular",
  hugo: "Hugo",
  docusaurus: "Docusaurus",
  "docusaurus-2": "Docusaurus",
  eleventy: "Eleventy",
  hono: "Hono",
  express: "Express",
  fastapi: "FastAPI",
  flask: "Flask",
};

export function frameworkLabel(framework?: string | null): string | undefined {
  if (!framework) return undefined;
  return (
    FRAMEWORK_LABELS[framework] ||
    framework.charAt(0).toUpperCase() + framework.slice(1)
  );
}

/** Lower-cased host without a leading `www.`, for comparing domains. */
export function hostKey(host: string): string {
  return host.trim().toLowerCase().replace(/^www\./, "");
}

export function hostOf(url: string): string {
  try {
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(normalized).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isVercelHost(host: string): boolean {
  return host.toLowerCase().endsWith(".vercel.app");
}

function shortest(hosts: string[]): string | undefined {
  return [...hosts].sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
}

/**
 * Same rule Vercel uses for VERCEL_PROJECT_PRODUCTION_URL: the shortest
 * production custom domain, or the shortest vercel.app domain if there is none.
 */
export function pickProductionHost(hosts: string[]): string | undefined {
  const custom = hosts.filter((h) => !isVercelHost(h));
  return shortest(custom.length > 0 ? custom : hosts);
}

/** One entry of `GET /v9/projects/{id}/domains`. */
export type RawProjectDomain = {
  name?: string;
  redirect?: string | null;
  gitBranch?: string | null;
  customEnvironmentId?: string | null;
  verified?: boolean;
};

/**
 * Replaces a project's domain list with the one from the project-domains
 * endpoint, which is up to date as soon as a domain is added. (The project
 * list only learns about new domains at the next production deploy.)
 * Unverified domains are kept for matching but never chosen as the URL.
 */
export function applyProjectDomains(
  project: RawVercelProject,
  domains: RawProjectDomain[]
): RawVercelProject {
  const alias = domains
    .filter((d) => typeof d.name === "string" && d.name.length > 0 && !d.customEnvironmentId)
    .map((d) => ({
      domain: d.name as string,
      target: "PRODUCTION",
      redirect: d.redirect ?? (d.verified === false ? "unverified" : null),
      gitBranch: d.gitBranch ?? null,
    }));
  return { ...project, alias };
}

/**
 * Turns a project into an app record, or null when the project has no
 * production deployment and no production domain (nothing to link to).
 */
export function toVercelApp(project: RawVercelProject): VercelApp | null {
  if (!project?.id || !project?.name) return null;

  const productionDomains = (project.alias ?? []).filter(
    (d) =>
      typeof d?.domain === "string" &&
      d.domain.length > 0 &&
      (!d.target || d.target.toUpperCase() === "PRODUCTION")
  );

  // Domains that serve the app directly (not redirects or branch domains).
  const configuredHosts = Array.from(
    new Set(
      productionDomains
        .filter((d) => !d.redirect && !d.gitBranch)
        .map((d) => (d.domain as string).toLowerCase())
    )
  );

  const production = project.targets?.production ?? null;
  const automatic = new Set(
    (production?.automaticAliases ?? []).map((a) => String(a).toLowerCase())
  );
  const productionAliases = (production?.alias ?? [])
    .filter((a): a is string => typeof a === "string" && a.length > 0)
    .map((a) => a.toLowerCase());
  const branchAliases = productionAliases.filter((a) => a.includes("-git-"));
  const deploymentHosts = productionAliases.filter(
    (a) =>
      !a.includes("-git-") &&
      !automatic.has(a) &&
      !isTeamScopedAlias(a, project.name, branchAliases)
  );

  if (!production && configuredHosts.length === 0) return null;

  const host = pickProductionHost(
    configuredHosts.length > 0 ? configuredHosts : deploymentHosts
  );
  if (!host) return null;

  const hosts = Array.from(
    new Set([
      ...configuredHosts,
      ...productionDomains.map((d) => (d.domain as string).toLowerCase()),
      ...deploymentHosts,
    ])
  );

  const repo =
    project.link?.type === "github" && project.link.org && project.link.repo
      ? {
          repoName: project.link.repo,
          repoUrl: `https://github.com/${project.link.org}/${project.link.repo}`,
        }
      : {};

  const deployedAt =
    production?.createdAt ??
    project.latestDeployments?.find((d) => d.target === "production")
      ?.createdAt ??
    project.updatedAt;

  return {
    projectId: project.id,
    projectName: project.name,
    url: `https://${host}`,
    configuredHosts,
    hosts,
    framework: frameworkLabel(project.framework),
    ...repo,
    deployedAt,
    fullyProtected:
      project.ssoProtection?.deploymentType === "all" ||
      project.passwordProtection?.deploymentType === "all",
  };
}

/**
 * Whether the site serving this code is private: its own project (found by
 * its production host, e.g. VERCEL_PROJECT_PRODUCTION_URL) protects every
 * deployment. Unknown counts as public, the safe default.
 */
export function isSitePrivate(apps: VercelApp[], productionHost?: string): boolean {
  if (!productionHost) return false;
  const key = hostKey(productionHost.replace(/^https?:\/\//, "").replace(/\/.*$/, ""));
  const self = apps.find((app) => app.hosts.some((h) => hostKey(h) === key));
  return self?.fullyProtected === true;
}

const ACRONYMS = new Set([
  "ai", "api", "aws", "crm", "g1", "gpt", "irap", "llm", "pmp", "pwa", "rca", "seo", "ui", "ux",
]);

/**
 * Vercel gives every project a team-scoped alias, <project>-<team>.vercel.app,
 * next to branch aliases <project>-git-<branch>-<team>.vercel.app. Those can
 * sit behind Vercel login, so they are never used as the public URL.
 */
export function isTeamScopedAlias(
  host: string,
  projectName: string,
  branchAliases: string[]
): boolean {
  const prefix = `${projectName.toLowerCase()}-`;
  if (!host.startsWith(prefix)) return false;
  const teamPart = host.slice(prefix.length);
  return branchAliases.some((b) => b.endsWith(`-${teamPart}`));
}

/** A one-off deployment URL: <project>-<9-character hash>-<team>.vercel.app. */
export function isDeploymentUrlFor(host: string, projectName: string): boolean {
  const prefix = `${projectName.toLowerCase()}-`;
  return (
    isVercelHost(host) &&
    host.startsWith(prefix) &&
    /^[a-z0-9]{9}-/.test(host.slice(prefix.length))
  );
}

/**
 * Addresses to read an app's title and description from, best first: the
 * link shown, then the project's other production domains (custom ones
 * first). A just-added domain may not answer yet; an older one usually does.
 */
export function siteMetaUrls(app: VercelApp, linkUrl: string, max = 3): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  const add = (url: string) => {
    const key = hostKey(hostOf(url));
    if (!key || seen.has(key)) return;
    seen.add(key);
    urls.push(url);
  };
  add(linkUrl);
  add(app.url);
  const others = [...app.configuredHosts].sort(
    (a, b) => Number(isVercelHost(a)) - Number(isVercelHost(b)) || a.length - b.length
  );
  for (const host of others) add(`https://${host}`);
  return urls.slice(0, max);
}

/** "canada-job-market" → "Canada Job Market"; drops a leading "v0-". */
export function titleFromProjectName(name: string): string {
  return name
    .replace(/^v0-/i, "")
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) =>
      ACRONYMS.has(word.toLowerCase())
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}
