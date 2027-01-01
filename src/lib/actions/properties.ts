"use server";

import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import {
  activityLogs,
  notificationJobs,
  properties,
  propertyDocuments,
  propertyImages,
  settings,
  subscriptions,
} from "@/db/schema";
import { processQueue } from "@/lib/email/queue";
import {
  propertySchema,
  slugify,
  toRow,
  type PropertyInput,
} from "@/lib/features/properties/schema";
import { requireAdmin } from "@/lib/auth";
import { deleteFile } from "@/lib/storage/r2";

const LIST = "/dashboard/properties";
const uuid = z.uuid();

export async function saveProperty(
  id: string | null,
  input: PropertyInput,
): Promise<{ id?: string; error?: string }> {
  const admin = await requireAdmin();
  const parsed = propertySchema.safeParse(input);
  if (!parsed.success || (id !== null && !uuid.safeParse(id).success))
    return { error: "Check the highlighted fields" };
  const row = toRow(parsed.data);
  const slug =
    row.slug || slugify(row.title) || crypto.randomUUID().slice(0, 8);

  try {
    const savedId = await getDb().transaction(async (tx) => {
      let saved: string;
      if (id) {
        const [current] = await tx
          .select()
          .from(properties)
          .where(eq(properties.id, id))
          .for("update");
        if (!current) throw new Error("Not found");
        // The slug is locked once the property has been published.
        await tx
          .update(properties)
          .set({ ...row, slug: current.publishedAt ? current.slug : slug })
          .where(eq(properties.id, id));
        saved = id;
      } else {
        const [created] = await tx
          .insert(properties)
          .values({ ...row, slug })
          .returning({ id: properties.id });
        saved = created.id;
      }
      await tx.insert(activityLogs).values({
        userId: admin.id,
        action: id ? "property.updated" : "property.created",
        entityType: "property",
        entityId: saved,
      });
      return saved;
    });
    revalidatePath(LIST);
    return { id: savedId };
  } catch (error) {
    console.error("Save failed", error);
    return { error: "Could not save. The slug may already be in use." };
  }
}

const change = z.enum([
  "publish",
  "unpublish",
  "archive",
  "restore",
  "feature",
  "unfeature",
]);

export async function changeProperty(
  id: string,
  action: z.infer<typeof change>,
): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success || !change.safeParse(action).success)
    return { error: "Invalid request" };

  let queued = 0;
  const error = await getDb().transaction(async (tx) => {
    // One change at a time, so the featured limit holds.
    await tx.execute(sql`select pg_advisory_xact_lock(5970)`);
    const [current] = await tx
      .select()
      .from(properties)
      .where(eq(properties.id, id))
      .for("update");
    if (!current) return "Property not found";
    let values: Partial<typeof properties.$inferInsert>;

    if (action === "publish") {
      const images = await tx.$count(
        propertyImages,
        eq(propertyImages.propertyId, id),
      );
      if (current.archivedAt) return "Restore the property first";
      if (images < 1 || images > 6)
        return "Add between 1 and 6 images before publishing";
      values = {
        isPublished: true,
        publishedAt: current.publishedAt ?? new Date(),
      };

      // Only a first publication of a sale or lease listing is ever announced.
      const [site] = await tx
        .select({ on: settings.notifyNewListings })
        .from(settings)
        .limit(1);
      if (
        !current.publishedAt &&
        site?.on &&
        (current.status === "for_sale" || current.status === "for_lease")
      ) {
        const active = await tx
          .select({ id: subscriptions.id })
          .from(subscriptions)
          .where(eq(subscriptions.status, "active"));
        if (active.length) {
          await tx
            .insert(notificationJobs)
            .values(
              active.map(({ id: subscriptionId }) => ({
                propertyId: id,
                subscriptionId,
              })),
            )
            .onConflictDoNothing();
          queued = active.length;
        }
      }
    } else if (action === "feature") {
      if (!current.isPublished || current.archivedAt)
        return "Only public listings can be featured";
      const featured = await tx.$count(
        properties,
        and(eq(properties.featured, true), sql`${properties.id} <> ${id}`),
      );
      if (featured >= 6) return "Six properties are already featured";
      values = { featured: true };
    } else if (action === "unpublish")
      values = { isPublished: false, featured: false };
    else if (action === "archive")
      values = { archivedAt: new Date(), featured: false };
    else if (action === "restore") values = { archivedAt: null };
    else values = { featured: false };

    await tx.update(properties).set(values).where(eq(properties.id, id));
    await tx
      .insert(activityLogs)
      .values({
        userId: admin.id,
        action: `property.${action}`,
        entityType: "property",
        entityId: id,
      });
  });

  // Sending happens after the commit: a failure here never undoes publication.
  if (queued)
    await processQueue().catch((cause) =>
      console.error("First batch failed", cause),
    );
  revalidatePath(LIST);
  return { error };
}

export async function deleteProperty(id: string): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { error: "Invalid request" };

  const keys = await getDb().transaction(async (tx) => {
    // Lock first, so an upload cannot be attached while the files are listed.
    await tx
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.id, id))
      .for("update");
    const images = await tx
      .select({ key: propertyImages.storageKey })
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, id));
    const documents = await tx
      .select({ key: propertyDocuments.storageKey })
      .from(propertyDocuments)
      .where(eq(propertyDocuments.propertyId, id));
    await tx.delete(properties).where(eq(properties.id, id));
    await tx.insert(activityLogs).values({
      userId: admin.id,
      action: "property.deleted",
      entityType: "property",
      entityId: id,
    });
    return [...images, ...documents];
  });

  await Promise.all(keys.map(({ key }) => deleteFile("media", key)));
  revalidatePath(LIST);
  return {};
}

export async function updateImage(
  id: string,
  change: { primary: true } | { moveUp: true } | { altText: string },
) {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return;

  await getDb().transaction(async (tx) => {
    const [image] = await tx
      .select()
      .from(propertyImages)
      .where(eq(propertyImages.id, id));
    if (!image) return;
    await tx
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.id, image.propertyId))
      .for("update");

    if ("altText" in change) {
      await tx
        .update(propertyImages)
        .set({ altText: z.string().trim().max(200).parse(change.altText) })
        .where(eq(propertyImages.id, id));
    } else if ("primary" in change) {
      await tx
        .update(propertyImages)
        .set({ isPrimary: false })
        .where(eq(propertyImages.propertyId, image.propertyId));
      await tx
        .update(propertyImages)
        .set({ isPrimary: true })
        .where(eq(propertyImages.id, id));
    } else {
      const all = await tx
        .select()
        .from(propertyImages)
        .where(eq(propertyImages.propertyId, image.propertyId))
        .orderBy(asc(propertyImages.position));
      const previous = all[all.findIndex((item) => item.id === id) - 1];
      if (!previous) return;
      await tx
        .update(propertyImages)
        .set({ position: previous.position })
        .where(eq(propertyImages.id, id));
      await tx
        .update(propertyImages)
        .set({ position: image.position })
        .where(eq(propertyImages.id, previous.id));
    }
  });
  revalidatePath(`${LIST}/[id]`, "page");
}
