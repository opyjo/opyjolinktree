import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import { getAuth, Auth } from "firebase-admin/auth";
import { getFirestore, Firestore } from "firebase-admin/firestore";

export const isFirebaseAdminConfigured = Boolean(
  process.env.FIREBASE_ADMIN_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY
);

let app: App | null = null;
let adminAuth: Auth | null = null;
let adminDb: Firestore | null = null;

if (isFirebaseAdminConfigured) {
  if (getApps().length === 0) {
    try {
      let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY || "";
      privateKey = privateKey.replace(/^["']|["']$/g, "");
      privateKey = privateKey.replace(/\\n/g, "\n");

      app = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey,
        }),
      });

      adminAuth = getAuth(app);
      adminDb = getFirestore(app);
    } catch (error) {
      console.error("Error initializing Firebase Admin:", error);
      app = null;
      adminAuth = null;
      adminDb = null;
    }
  } else {
    app = getApps()[0];
    adminAuth = getAuth(app);
    adminDb = getFirestore(app);
  }
}

export { app, adminAuth, adminDb };
