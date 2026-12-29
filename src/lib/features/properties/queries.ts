import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  isNull,
  ne,
  sql,
} from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { properties, propertyDocuments, propertyImages } from "@/db/schema";

export const PAGE_SIZE = 12;
const isPublic = and(
  eq(properties.isPublished, true),
  isNull(properties.archivedAt),
);

const cards = () =>
  getDb()
    .select({
      ...getTableColumns(properties),
      imageUrl: propertyImages.url,
      imageAlt: propertyImages.altText,
    })
    .from(properties)
    .leftJoin(
      propertyImages,
      and(
        eq(propertyImages.propertyId, properties.id),
        eq(propertyImages.isPrimary, true),
      ),
    )
    .$dynamic();

export type PropertyCardData = Awaited<ReturnType<typeof cards>>[number];

export async function listProperties(page: number) {
  await connection();
  const [items, total, featured] = await Promise.all([
    cards()
      .where(isPublic)
      .orderBy(desc(properties.publishedAt), desc(properties.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    getDb().$count(properties, isPublic),
    cards()
      .where(and(isPublic, eq(properties.featured, true)))
      .orderBy(desc(properties.publishedAt))
      .limit(6),
  ]);
  return { items, total, featured };
}

export async function getProperty(slug: string) {
  await connection();
  const db = getDb();
  const [property] = await db
    .select()
    .from(properties)
    .where(and(isPublic, eq(properties.slug, slug)));
  if (!property) return null;

  const [images, documents, related] = await Promise.all([
    db
      .select()
      .from(propertyImages)
      .where(eq(propertyImages.propertyId, property.id))
      .orderBy(desc(propertyImages.isPrimary), asc(propertyImages.position)),
    db
      .select()
      .from(propertyDocuments)
      .where(eq(propertyDocuments.propertyId, property.id)),
    cards()
      .where(and(isPublic, ne(properties.id, property.id)))
      .orderBy(
        desc(sql`${properties.category} = ${property.category}`),
        desc(sql`${properties.type} = ${property.type}`),
        desc(sql`${properties.province} = ${property.province}`),
        desc(properties.publishedAt),
      )
      .limit(3),
  ]);
  return { property, images, documents, related };
}
