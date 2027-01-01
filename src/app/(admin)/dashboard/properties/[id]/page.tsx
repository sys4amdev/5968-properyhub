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
import { Suspense } from "react";
import { emailStatus } from "@/lib/features/settings/email-status";

async function EditProperty({
  params,
}: {
  params: PageProps<"/dashboard/properties/[id]">["params"];
}) {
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

  const email = await emailStatus();
  const publishNote = property.publishedAt
    ? "No subscriber emails: it was published before."
    : `New listing emails: ${email.on ? "Yes" : "No"}. Sent today: ${email.today} of 100. Queued: ${email.queued}.`;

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
        publishNote={publishNote}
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

function EditPropertyLoading() {
  return (
    <div role="status" className="grid gap-4">
      <div className="h-8 w-64 animate-pulse rounded-md bg-muted" />

      <div className="h-12 animate-pulse rounded-md bg-muted" />

      <div className="grid gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>

      <span className="sr-only">Loading property...</span>
    </div>
  );
}

export default function EditPropertyPage({
  params,
}: PageProps<"/dashboard/properties/[id]">) {
  return (
    <Suspense fallback={<EditPropertyLoading />}>
      <EditProperty params={params} />
    </Suspense>
  );
}
