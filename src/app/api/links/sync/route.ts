import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/adminApp";
import { verifyAuthToken, isAdmin } from "@/lib/firebase/auth-server";
import { appLinks } from "@/data/links";
import { canonicalUrlKey } from "@/lib/utils";

/**
 * POST /api/links/sync
 * Admin-only endpoint that adds any missing apps from the 26-app Vercel
 * registry (src/data/links.ts) into Firestore without duplicating existing URLs.
 */
export async function POST(request: NextRequest) {
  if (!adminDb) {
    return NextResponse.json(
      { error: "Firestore is not configured in this environment." },
      { status: 503 }
    );
  }

  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.replace("Bearer ", "");
    const decodedToken = await verifyAuthToken(token);

    if (!isAdmin(decodedToken.email)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const snapshot = await adminDb.collection("links").get();
    const existingKeys = new Set<string>();
    let maxOrder = -1;

    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (typeof data.url === "string") {
        existingKeys.add(canonicalUrlKey(data.url));
      }
      if (typeof data.order === "number" && data.order > maxOrder) {
        maxOrder = data.order;
      }
    });

    const missing = appLinks.filter(
      (app) => !existingKeys.has(canonicalUrlKey(app.url))
    );

    if (missing.length === 0) {
      return NextResponse.json({ added: 0, total: snapshot.size });
    }

    const batch = adminDb.batch();
    const now = Date.now();
    const linksRef = adminDb.collection("links");

    missing.forEach((app, index) => {
      const docRef = linksRef.doc(app.id);
      batch.set(
        docRef,
        {
          name: app.name,
          url: app.url,
          repoName: app.repoName,
          repoUrl: app.repoUrl,
          description: app.description,
          category: app.category,
          status: app.status,
          language: app.language,
          stack: app.stack,
          tag: app.tag || null,
          featured: Boolean(app.featured),
          pushedAt: app.pushedAt,
          monogram: app.monogram,
          order: maxOrder + 1 + index,
          createdAt: Date.parse(app.pushedAt) || now,
          updatedAt: now,
        },
        { merge: true }
      );
    });

    await batch.commit();

    return NextResponse.json({
      added: missing.length,
      total: snapshot.size + missing.length,
    });
  } catch (error) {
    console.error("Error syncing Vercel registry:", error);
    return NextResponse.json(
      { error: "Failed to sync Vercel registry" },
      { status: 500 }
    );
  }
}
