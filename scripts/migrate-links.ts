/**
 * Migration script to seed all 26 Vercel-hosted applications from
 * src/data/links.ts into Firestore using deterministic document IDs.
 *
 * Usage: npx tsx scripts/migrate-links.ts
 */

import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { appLinks } from "../src/data/links";

async function migrateLinks() {
  console.log("Starting Vercel registry migration...");
  console.log(`Found ${appLinks.length} Vercel applications to sync\n`);

  try {
    let adminDb;
    if (getApps().length === 0) {
      let privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY || "";
      privateKey = privateKey.replace(/^["']|["']$/g, "");
      privateKey = privateKey.replace(/\\n/g, "\n");

      const app = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey,
        }),
      });

      adminDb = getFirestore(app);
    } else {
      adminDb = getFirestore();
    }

    const batch = adminDb.batch();
    const linksRef = adminDb.collection("links");
    const now = Date.now();

    appLinks.forEach((app, index) => {
      const docRef = linksRef.doc(app.id);
      const linkData = {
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
        order: app.order ?? index,
        createdAt: Date.parse(app.pushedAt) || now,
        updatedAt: now,
      };

      console.log(`  Syncing: ${app.name} (${app.url})`);
      batch.set(docRef, linkData, { merge: true });
    });

    await batch.commit();
    const snapshot = await linksRef.get();
    console.log(`\nMigration complete! Total links in Firestore: ${snapshot.size}`);
    process.exit(0);
  } catch (error) {
    console.error("\nMigration failed:", error);
    process.exit(1);
  }
}

migrateLinks();
