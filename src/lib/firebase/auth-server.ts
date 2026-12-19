/**
 * Server-side auth helpers
 * DO NOT import in client components!
 * Only use in API routes and server components
 */

import { adminAuth } from "./adminApp";

/**
 * Verify Firebase ID token (server-side only)
 */
export async function verifyAuthToken(token: string) {
  if (!adminAuth) {
    throw new Error("Firebase Admin is not configured");
  }
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    console.error("Error verifying auth token:", error);
    throw new Error("Invalid or expired token");
  }
}

/**
 * Check if user is admin based on email
 */
export function isAdmin(email: string | undefined): boolean {
  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
  if (!adminEmail || !email) return false;
  return email === adminEmail;
}

/**
 * True when the request carries a valid ID token for the admin account.
 * Never throws.
 */
export async function isAdminRequest(request: Request): Promise<boolean> {
  const header = request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) return false;
  try {
    const decoded = await verifyAuthToken(header.slice("Bearer ".length));
    return isAdmin(decoded.email);
  } catch {
    return false;
  }
}
