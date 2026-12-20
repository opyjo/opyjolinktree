import type { AppCategory, Link } from "@/types/link";

export function formatHostname(url: string): string {
  try {
    const normalized = url.startsWith("http") ? url : `https://${url}`;
    return new URL(normalized).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
}

export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function canonicalUrlKey(url: string): string {
  return formatHostname(url).toLowerCase() + safePathname(url).toLowerCase();
}

function safePathname(url: string): string {
  try {
    const path = new URL(normalizeUrl(url)).pathname;
    return path === "/" ? "" : path.replace(/\/$/, "");
  } catch {
    return "";
  }
}

export function formatMonthYear(isoDate?: string, fallbackTs?: number): string {
  let date: Date | null = null;
  if (isoDate) {
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }
  if (!date && fallbackTs) {
    const parsed = new Date(fallbackTs);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }
  if (!date) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function getMonogram(link: Pick<Link, "monogram" | "name">): string {
  if (link.monogram && link.monogram.trim()) {
    return link.monogram.trim().slice(0, 2).toUpperCase();
  }
  const words = link.name
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return "AP";
}

export function getCategoryTone(category?: string): string {
  switch (category as AppCategory) {
    case "Products":
      return "tone-products";
    case "AI & Career":
      return "tone-ai";
    case "Learning":
      return "tone-learning";
    case "Data & Insights":
      return "tone-data";
    case "Client & Brand":
      return "tone-brand";
    case "Utilities":
      return "tone-utilities";
    default:
      return "tone-default";
  }
}

/** Hosts that are not apps in their own right (profile links and the like). */
const NON_APP_HOSTS = new Set(["github.com"]);

/** True when the app lives on its own domain rather than a vercel.app address. */
export function hasCustomDomain(url: string): boolean {
  const host = formatHostname(url).toLowerCase();
  return Boolean(host) && !host.endsWith(".vercel.app") && !NON_APP_HOSTS.has(host);
}

export function getSortTimestamp(link: Link): number {
  if (link.pushedAt) {
    const parsed = Date.parse(link.pushedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return link.updatedAt || link.createdAt || 0;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
