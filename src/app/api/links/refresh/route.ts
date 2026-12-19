import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { isAdminRequest } from "@/lib/firebase/auth-server";
import {
  isVercelSyncConfigured,
  SITE_META_TAG,
  VERCEL_PROJECTS_TAG,
} from "@/lib/vercel-server";

/**
 * POST /api/links/refresh
 * Admin-only. Drops the cached Vercel project list (normally refreshed every
 * five minutes) and the cached page titles, so the next load is current.
 */
export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isVercelSyncConfigured()) {
    return NextResponse.json(
      { error: "Vercel sync is off: set VERCEL_API_TOKEN for this project." },
      { status: 503 }
    );
  }

  revalidateTag(VERCEL_PROJECTS_TAG, { expire: 0 });
  revalidateTag(SITE_META_TAG, { expire: 0 });

  return NextResponse.json({ refreshed: true });
}
