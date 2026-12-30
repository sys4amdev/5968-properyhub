import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { properties, propertyDocuments, propertyImages } from "@/db/schema";
import { MediaManager } from "@/lib/features/properties/media-manager";
import { PropertyActions } from "@/lib/features/properties/property-actions";
import { PropertyForm } from "@/lib/features/properties/property-form";
import {
  emptyProperty,
  type PropertyInput,
} from "@/lib/features/properties/schema";
import { requireAdmin } from "@/lib/auth";

export default async function EditPropertyPage({
  params,
}: PageProps<"/dashboard/properties/[id]">) {
  await requireAdmin();
  const id = z.uuid().safeParse((await params).id).data;
  if (!id) notFound();

  const db = getDb();
  const [property] = await db
    .select()
    .from(properties)
    .where(eq(properties.id, id));
  if (!property) notFound();
  const [images, documents] = await Promise.all([
    db
      .select()
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, id))
      .orderBy(asc(propertyImages.position)),
    db
      .select()
      .from(propertyDocuments)
      .where(eq(propertyDocuments.propertyId, id)),
  ]);
  const values = Object.fromEntries(
    Object.keys(emptyProperty).map((key) => [
      key,
      String(property[key as keyof PropertyInput] ?? ""),
    ]),
  ) as PropertyInput;

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">{property.title}</h1>
      <PropertyActions
        id={id}
        isPublished={property.isPublished}
        isArchived={!!property.archivedAt}
        featured={property.featured}
      />
      <PropertyForm
        key={id}
        id={id}
        values={values}
        slugLocked={!!property.publishedAt}
      />
      <MediaManager propertyId={id} images={images} documents={documents} />
    </div>
  );
}
