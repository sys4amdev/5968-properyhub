import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { propertyDocuments, propertyImages } from "@/db/schema";
import { deleteFile, listMedia } from "@/lib/storage/r2";

// Retention periods from the approved architecture.
export async function cleanUp() {
  const db = getDb();
  await db.execute(
    sql`delete from rate_limits where window_start < now() - interval '1 day'`,
  );
  await db.execute(
    sql`delete from property_views where viewed_at < now() - interval '90 days'`,
  );
  await db.execute(
    sql`delete from activity_logs where created_at < now() - interval '12 months'`,
  );
  await db.execute(
    sql`delete from email_logs where created_at < now() - interval '12 months'`,
  );
  await db.execute(
    sql`delete from enquiries where created_at < now() - interval '24 months'`,
  );
  await db.execute(
    sql`delete from subscriptions where status = 'pending' and unsubscribed_at is null and confirm_expires_at < now() - interval '7 days'`,
  );

  const files = await listMedia();
  const [images, documents] = await Promise.all([
    db.select({ key: propertyImages.storageKey }).from(propertyImages),
    db.select({ key: propertyDocuments.storageKey }).from(propertyDocuments),
  ]);
  const used = new Set([...images, ...documents].map((row) => row.key));
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  for (const file of files) {
    if (!used.has(file.key) && file.modified.getTime() < dayAgo)
      await deleteFile("media", file.key);
  }
}
