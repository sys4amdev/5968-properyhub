import "server-only";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { properties, propertyViews } from "@/db/schema";

// Counts one view per property per visitor in a rolling 24 hours.
export function recordView(
  propertyId: string,
  visitorHash: string,
  db = getDb(),
) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${propertyId + visitorHash}))`,
    );
    const [property] = await tx
      .select({ id: properties.id })
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.isPublished, true),
          isNull(properties.archivedAt),
        ),
      );
    if (!property) return false;

    const seen = await tx.$count(
      propertyViews,
      and(
        eq(propertyViews.propertyId, propertyId),
        eq(propertyViews.visitorHash, visitorHash),
        gt(propertyViews.viewedAt, new Date(Date.now() - 24 * 60 * 60 * 1000)),
      ),
    );
    if (seen) return false;

    await tx.insert(propertyViews).values({ propertyId, visitorHash });
    // A view is not an edit, so the updated date is kept.
    await tx
      .update(properties)
      .set({
        viewCount: sql`${properties.viewCount} + 1`,
        updatedAt: sql`${properties.updatedAt}`,
      })
      .where(eq(properties.id, propertyId));
    return true;
  });
}
