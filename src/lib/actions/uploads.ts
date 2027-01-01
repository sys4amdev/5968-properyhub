"use server";

import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { MAX_IMAGES, UPLOAD_RULES } from "@/lib/constants/uploads";
import { getDb } from "@/db";
import {
  activityLogs,
  properties,
  propertyDocuments,
  propertyImages,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { detectMimeType } from "@/lib/storage/detect";
import {
  deleteFile,
  publishFile,
  readUpload,
  signUpload,
} from "@/lib/storage/r2";

const kind = z.enum(["image", "document"]);
const requestSchema = z.object({
  propertyId: z.uuid(),
  kind,
  type: z.string(),
  size: z.number().int().positive(),
});
const attachSchema = z.object({
  propertyId: z.uuid(),
  kind,
  key: z.string(),
  name: z.string().trim().min(1).max(200),
});
const removeSchema = z.object({ kind, id: z.uuid() });

type SignedUpload =
  | { ok: true; key: string; url: string }
  | { ok: false; error: string };

export async function requestUpload(
  input: z.input<typeof requestSchema>,
): Promise<SignedUpload> {
  await requireAdmin();
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid file" };

  const { propertyId, kind, type, size } = parsed.data;
  const rule = UPLOAD_RULES[kind];
  if (!(rule.types as readonly string[]).includes(type))
    return { ok: false, error: "File type not allowed" };
  if (size > rule.maxBytes) return { ok: false, error: "File is too large" };

  const key = `pending/${propertyId}/${crypto.randomUUID()}`;
  return { ok: true, key, url: await signUpload(key, type, size) };
}

export async function attachUpload(input: z.input<typeof attachSchema>) {
  const admin = await requireAdmin();
  const parsed = attachSchema.safeParse(input);
  if (
    !parsed.success ||
    !parsed.data.key.startsWith(`pending/${parsed.data.propertyId}/`)
  ) {
    return { error: "Invalid upload" };
  }

  const { propertyId, kind, key, name } = parsed.data;
  const rule = UPLOAD_RULES[kind];
  const file = await readUpload(key, rule.maxBytes).catch(() => null);
  const mimeType = file && detectMimeType(file);
  if (
    !file ||
    !mimeType ||
    !(rule.types as readonly string[]).includes(mimeType)
  ) {
    await deleteFile("upload", key);
    return { error: "The file failed verification" };
  }

  const storageKey = `properties/${propertyId}/${crypto.randomUUID()}`;
  try {
    const url = await publishFile(
      storageKey,
      file,
      mimeType,
      kind === "document" ? name : undefined,
    );
    const row = {
      propertyId,
      storageKey,
      url,
      originalName: name,
      mimeType,
      sizeBytes: file.length,
    };

    await getDb().transaction(async (tx) => {
      // Locks the property so parallel uploads cannot exceed the image limit.
      const [property] = await tx
        .select({ id: properties.id })
        .from(properties)
        .where(eq(properties.id, propertyId))
        .for("update");
      if (!property) throw new Error("Property not found");

      if (kind === "image") {
        const images = await tx
          .select({
            position: propertyImages.position,
            isPrimary: propertyImages.isPrimary,
          })
          .from(propertyImages)
          .where(eq(propertyImages.propertyId, propertyId));
        const position = [...Array(MAX_IMAGES).keys()].find((n) =>
          images.every((image) => image.position !== n),
        );
        if (position === undefined) throw new Error("Image limit reached");
        await tx.insert(propertyImages).values({
          ...row,
          position,
          isPrimary: !images.some((image) => image.isPrimary),
        });
      } else {
        await tx.insert(propertyDocuments).values(row);
      }
      await tx.insert(activityLogs).values({
        userId: admin.id,
        action: `${kind}.added`,
        entityType: "property",
        entityId: propertyId,
      });
    });
  } catch (error) {
    console.error("Attach failed", error);
    await deleteFile("media", storageKey);
    return {
      error: "Could not save the file. A property can have up to 6 images.",
    };
  }

  await deleteFile("upload", key);
  return {};
}

export async function removeUpload(input: z.input<typeof removeSchema>) {
  const admin = await requireAdmin();
  const parsed = removeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid file" };
  const { kind, id } = parsed.data;
  const table = kind === "image" ? propertyImages : propertyDocuments;

  const result = await getDb().transaction(async (tx) => {
    const [file] = await tx.select().from(table).where(eq(table.id, id));
    if (!file) return { error: "File not found" };
    const [property] = await tx
      .select({ isPublished: properties.isPublished })
      .from(properties)
      .where(eq(properties.id, file.propertyId))
      .for("update");

    if (kind === "image") {
      const images = await tx
        .select()
        .from(propertyImages)
        .where(eq(propertyImages.propertyId, file.propertyId))
        .orderBy(asc(propertyImages.position));
      if (property.isPublished && images.length === 1)
        return { error: "A published property needs an image" };
      await tx.delete(table).where(eq(table.id, id));
      const next = images.find((image) => image.id !== id);
      if (next && images.some((image) => image.id === id && image.isPrimary)) {
        await tx
          .update(propertyImages)
          .set({ isPrimary: true })
          .where(eq(propertyImages.id, next.id));
      }
    } else {
      await tx.delete(table).where(eq(table.id, id));
    }
    await tx.insert(activityLogs).values({
      userId: admin.id,
      action: `${kind}.removed`,
      entityType: "property",
      entityId: file.propertyId,
    });
    return { key: file.storageKey };
  });

  if ("error" in result) return { error: result.error };
  await deleteFile("media", result.key);
  return {};
}
