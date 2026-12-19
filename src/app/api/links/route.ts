import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/adminApp";
import {
  verifyAuthToken,
  isAdmin,
  isAdminRequest,
} from "@/lib/firebase/auth-server";
import { loadLinksFromServer } from "@/lib/links-server";
import { normalizeUrl } from "@/lib/utils";
import type { Link, CreateLinkDto, UpdateLinkDto } from "@/types/link";

function sanitizeStack(stack: unknown): string[] | undefined {
  if (Array.isArray(stack)) {
    return stack
      .map((s) => String(s).trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof stack === "string") {
    return stack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return undefined;
}

// GET - Fetch all links (public). Admins can add ?includeHidden=1 to also
// receive apps hidden from the public index.
export async function GET(request: NextRequest) {
  const includeHidden =
    request.nextUrl.searchParams.get("includeHidden") === "1" &&
    (await isAdminRequest(request));
  const result = await loadLinksFromServer({ includeHidden });
  return NextResponse.json(result.links, {
    headers: {
      "Cache-Control": "no-store",
      "X-Links-Source": result.source,
      "X-Links-Missing": String(result.missingFromFirestore),
      "X-Links-Hidden": String(result.hiddenCount),
    },
  });
}

// POST - Create new link (authenticated admin)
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

    const body: CreateLinkDto = await request.json();

    if (!body.name || !body.url || !body.description) {
      return NextResponse.json(
        { error: "Missing required fields: name, url, description" },
        { status: 400 }
      );
    }

    const now = Date.now();
    const stack = sanitizeStack(body.stack);
    const linkData: Record<string, unknown> = {
      name: body.name.trim(),
      url: normalizeUrl(body.url),
      description: body.description.trim(),
      tag: body.tag?.trim() || null,
      category: body.category || "Utilities",
      status: body.status || "live",
      language: body.language?.trim() || null,
      repoUrl: body.repoUrl ? normalizeUrl(body.repoUrl) : null,
      repoName: body.repoName?.trim() || null,
      stack: stack || [],
      featured: Boolean(body.featured),
      pushedAt: body.pushedAt || null,
      monogram: body.monogram?.trim().slice(0, 2).toUpperCase() || null,
      order: Number.isFinite(body.order) ? body.order : 0,
      hidden: Boolean(body.hidden),
      vercelProjectId: body.vercelProjectId?.trim() || null,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await adminDb.collection("links").add(linkData);

    const newLink: Link = {
      id: docRef.id,
      name: linkData.name as string,
      url: linkData.url as string,
      description: linkData.description as string,
      category: linkData.category as string,
      status: linkData.status as Link["status"],
      tag: (linkData.tag as string | null) || undefined,
      language: (linkData.language as string | null) || undefined,
      repoUrl: (linkData.repoUrl as string | null) || undefined,
      repoName: (linkData.repoName as string | null) || undefined,
      stack: (linkData.stack as string[]) || [],
      featured: Boolean(linkData.featured),
      pushedAt: (linkData.pushedAt as string | null) || undefined,
      monogram: (linkData.monogram as string | null) || undefined,
      order: linkData.order as number,
      hidden: Boolean(linkData.hidden),
      vercelProjectId: (linkData.vercelProjectId as string | null) || undefined,
      createdAt: now,
      updatedAt: now,
    };

    return NextResponse.json(newLink, { status: 201 });
  } catch (error) {
    console.error("Error creating link:", error);
    return NextResponse.json(
      { error: "Failed to create link" },
      { status: 500 }
    );
  }
}

// PUT - Update existing link (authenticated admin)
export async function PUT(request: NextRequest) {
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

    const body: UpdateLinkDto = await request.json();

    if (!body.id) {
      return NextResponse.json({ error: "Missing link ID" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {
      updatedAt: Date.now(),
    };

    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.url !== undefined) updateData.url = normalizeUrl(body.url);
    if (body.description !== undefined)
      updateData.description = body.description.trim();
    if (body.tag !== undefined) updateData.tag = body.tag?.trim() || null;
    if (body.category !== undefined) updateData.category = body.category;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.language !== undefined)
      updateData.language = body.language?.trim() || null;
    if (body.repoUrl !== undefined)
      updateData.repoUrl = body.repoUrl ? normalizeUrl(body.repoUrl) : null;
    if (body.repoName !== undefined)
      updateData.repoName = body.repoName?.trim() || null;
    if (body.stack !== undefined)
      updateData.stack = sanitizeStack(body.stack) || [];
    if (body.featured !== undefined) updateData.featured = Boolean(body.featured);
    if (body.pushedAt !== undefined)
      updateData.pushedAt = body.pushedAt || null;
    if (body.monogram !== undefined)
      updateData.monogram =
        body.monogram?.trim().slice(0, 2).toUpperCase() || null;
    if (body.order !== undefined)
      updateData.order = Number.isFinite(body.order) ? body.order : 0;
    if (body.hidden !== undefined) updateData.hidden = Boolean(body.hidden);
    if (body.vercelProjectId !== undefined)
      updateData.vercelProjectId = body.vercelProjectId?.trim() || null;

    await adminDb.collection("links").doc(body.id).set(updateData, {
      merge: true,
    });

    const updatedDoc = await adminDb.collection("links").doc(body.id).get();
    if (!updatedDoc.exists) {
      return NextResponse.json({ error: "Link not found" }, { status: 404 });
    }

    const updatedLink: Link = {
      id: updatedDoc.id,
      ...updatedDoc.data(),
    } as Link;

    return NextResponse.json(updatedLink);
  } catch (error) {
    console.error("Error updating link:", error);
    return NextResponse.json(
      { error: "Failed to update link" },
      { status: 500 }
    );
  }
}

// DELETE - Delete link (authenticated admin)
export async function DELETE(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing link ID" }, { status: 400 });
    }

    await adminDb.collection("links").doc(id).delete();

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("Error deleting link:", error);
    return NextResponse.json(
      { error: "Failed to delete link" },
      { status: 500 }
    );
  }
}
