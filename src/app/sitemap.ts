import { desc } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getDb } from "@/db";
import { properties } from "@/db/schema";
import { isPublic } from "@/lib/features/properties/search";
import { SITE_URL } from "@/lib/seo/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const listings = await getDb()
    .select({ slug: properties.slug, updatedAt: properties.updatedAt })
    .from(properties)
    .where(isPublic)
    .orderBy(desc(properties.publishedAt))
    .limit(45_000);

  return [
    ...["", "/about", "/services", "/contact", "/privacy", "/terms"].map(
      (path) => ({ url: `${SITE_URL}${path || "/"}` }),
    ),
    ...listings.map((row) => ({
      url: `${SITE_URL}/properties/${row.slug}`,
      lastModified: row.updatedAt,
    })),
  ];
}
