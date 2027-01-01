import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { properties } from "../src/db/schema";
import { parseFilters } from "../src/lib/features/properties/filters";
import { searchClauses } from "../src/lib/features/properties/search";

test("price filters need a comparable status", () => {
  assert.equal(parseFilters({ min: "5", sort: "price_asc" }).min, undefined);
  assert.equal(parseFilters({ status: "for_lease", min: "5" }).min, undefined);
  assert.equal(
    parseFilters({ status: "for_lease", period: "week", min: "5" }).min,
    5,
  );
  assert.equal(parseFilters({ page: "-1", type: "castle" }).page, 1);
});

test("price overlap, ordering and visibility", async () => {
  const client = new PGlite({ extensions: { pg_trgm } });
  for (const file of readdirSync("src/db/migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await client.exec(readFileSync(`src/db/migrations/${file}`, "utf8"));
  }
  const db = drizzle(client, { casing: "snake_case" });
  const base = {
    category: "residential",
    type: "house",
    status: "for_sale",
    province: "Morobe",
    isPublished: true,
    publishedAt: new Date(),
  } as const;
  await db.insert(properties).values([
    { ...base, title: "exact", slug: "a", pricingMode: "exact", price: "500" },
    {
      ...base,
      title: "range",
      slug: "b",
      pricingMode: "range",
      minPrice: "100",
      maxPrice: "300",
    },
    { ...base, title: "request", slug: "c", pricingMode: "on_request" },
    {
      ...base,
      title: "draft",
      slug: "d",
      pricingMode: "exact",
      price: "200",
      isPublished: false,
    },
  ]);
  const titles = async (params: Record<string, string>) => {
    const { where, orderBy } = searchClauses(
      parseFilters({ status: "for_sale", ...params }),
    );
    return (
      await db
        .select()
        .from(properties)
        .where(where)
        .orderBy(...orderBy)
    ).map((row) => row.title);
  };

  assert.deepEqual(await titles({ sort: "price_asc" }), [
    "range",
    "exact",
    "request",
  ]);
  assert.deepEqual(await titles({ sort: "price_desc" }), [
    "exact",
    "range",
    "request",
  ]);
  assert.deepEqual(await titles({ min: "250", max: "400" }), ["range"]);
  assert.deepEqual(await titles({ q: "exa" }), ["exact"]);
  assert.deepEqual(await titles({ q: "%" }), []);
});
