import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { properties, propertyViews } from "../src/db/schema";
import { recordView } from "../src/lib/features/properties/views";

test("one view per visitor in 24 hours", async () => {
  const client = new PGlite({ extensions: { pg_trgm } });
  for (const file of readdirSync("src/db/migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await client.exec(readFileSync(`src/db/migrations/${file}`, "utf8"));
  }
  const db = drizzle(client, {
    casing: "snake_case",
  }) as unknown as NonNullable<Parameters<typeof recordView>[2]>;
  const [property] = await db
    .insert(properties)
    .values({
      title: "House",
      slug: "house",
      category: "residential",
      type: "house",
      status: "for_sale",
      pricingMode: "on_request",
      province: "Morobe",
      isPublished: true,
      publishedAt: new Date(),
    })
    .returning();

  assert.equal(await recordView(property.id, "a", db), true);
  assert.equal(await recordView(property.id, "a", db), false);
  assert.equal(await recordView(property.id, "b", db), true);
  await db
    .update(propertyViews)
    .set({ viewedAt: new Date(Date.now() - 25 * 60 * 60 * 1000) });
  assert.equal(await recordView(property.id, "a", db), true);

  const [after] = await db.select().from(properties);
  assert.equal(after.viewCount, 3);
  assert.deepEqual(after.updatedAt, property.updatedAt);
});
