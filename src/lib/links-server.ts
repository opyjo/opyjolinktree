import { adminDb } from "@/lib/firebase/adminApp";
import { appLinks, getDefaultLinks } from "@/data/links";
import { canonicalUrlKey, normalizeUrl } from "@/lib/utils";
import type { Link } from "@/types/link";

export type LinksLoadResult = {
  links: Link[];
  source: "firestore" | "registry";
  missingFromFirestore: number;
};

const catalogByUrl = new Map(
  appLinks.map((app) => [canonicalUrlKey(app.url), app])
);

function enrichWithCatalog(link: Link): Link {
  const normalizedUrl = normalizeUrl(link.url);
  const catalogMatch = catalogByUrl.get(canonicalUrlKey(normalizedUrl));
  if (!catalogMatch) {
    return {
      ...link,
      url: normalizedUrl,
      status: link.status || "live",
      category: link.category || "Utilities",
    };
  }
  return {
    ...catalogMatch,
    ...link,
    url: normalizedUrl,
    repoUrl: link.repoUrl || catalogMatch.repoUrl,
    repoName: link.repoName || catalogMatch.repoName,
    category: link.category || catalogMatch.category,
    status: link.status || catalogMatch.status,
    language: link.language || catalogMatch.language,
    stack: link.stack && link.stack.length > 0 ? link.stack : catalogMatch.stack,
    pushedAt: link.pushedAt || catalogMatch.pushedAt,
    monogram: link.monogram || catalogMatch.monogram,
    featured:
      link.featured !== undefined ? link.featured : Boolean(catalogMatch.featured),
  };
}

export async function loadLinksFromServer(): Promise<LinksLoadResult> {
  if (!adminDb) {
    return {
      links: getDefaultLinks(),
      source: "registry",
      missingFromFirestore: 0,
    };
  }

  try {
    const snapshot = await adminDb
      .collection("links")
      .orderBy("order", "asc")
      .get();

    if (snapshot.empty) {
      return {
        links: getDefaultLinks(),
        source: "registry",
        missingFromFirestore: appLinks.length,
      };
    }

    const links: Link[] = snapshot.docs.map((doc) => {
      const data = doc.data() as Omit<Link, "id">;
      return enrichWithCatalog({
        id: doc.id,
        ...data,
        tag: data.tag || undefined,
      });
    });

    const existingKeys = new Set(links.map((item) => canonicalUrlKey(item.url)));
    const missingFromFirestore = appLinks.filter(
      (app) => !existingKeys.has(canonicalUrlKey(app.url))
    ).length;

    return {
      links,
      source: "firestore",
      missingFromFirestore,
    };
  } catch (error) {
    console.error("Error loading links from Firestore, falling back to registry:", error);
    return {
      links: getDefaultLinks(),
      source: "registry",
      missingFromFirestore: 0,
    };
  }
}
