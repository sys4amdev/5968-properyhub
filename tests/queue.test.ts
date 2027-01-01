import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import {
  emailLogs,
  notificationJobs,
  properties,
  settings,
  subscriptions,
} from "../src/db/schema";
import { reserveEmail } from "../src/lib/email/budget";
import { processQueue } from "../src/lib/email/queue";

test("toggle, daily limit, carry-over, unknown outcomes and cancellation", async () => {
  process.env.TOKEN_SECRET = "test-only";
  const client = new PGlite({ extensions: { pg_trgm } });
  for (const file of readdirSync("src/db/migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await client.exec(readFileSync(`src/db/migrations/${file}`, "utf8"));
  }
  const db = drizzle(client, {
    casing: "snake_case",
  }) as unknown as NonNullable<Parameters<typeof processQueue>[0]>;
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
  const people = await db
    .insert(subscriptions)
    .values(
      Array.from({ length: 72 }, (_, i) => ({
        name: "n",
        email: `p${i}@example.com`,
        status: "active" as const,
      })),
    )
    .returning();
  await db
    .insert(notificationJobs)
    .values(
      people.map((person) => ({
        propertyId: property.id,
        subscriptionId: person.id,
      })),
    );
  await db.insert(settings).values({ notifyNewListings: false });

  let calls = 0;
  // Behaves like the real sender: it reserves allowance first.
  const send: NonNullable<Parameters<typeof processQueue>[1]> = async ({
    to,
    type,
  }) =>
    (await reserveEmail({ recipient: to, type }, db))
      ? (calls++, "accepted")
      : "no_budget";
  const run = () => processQueue(db, send, 0);
  const count = (status: "queued" | "sent" | "unknown" | "cancelled") =>
    db.$count(notificationJobs, eq(notificationJobs.status, status));

  assert.equal(await run(), 0);
  await db.update(settings).set({ notifyNewListings: true });
  assert.equal(await run(), 70);
  assert.equal(await run(), 0);
  assert.equal(await count("queued"), 2);

  // Next day: one job has an unknown outcome and is not sent again.
  await db.delete(emailLogs);
  assert.equal(await processQueue(db, async () => "unknown", 0), 0);
  assert.equal(await count("unknown"), 2);
  assert.equal(await run(), 0);
  assert.equal(calls, 70);

  await db
    .update(notificationJobs)
    .set({ status: "queued" })
    .where(eq(notificationJobs.status, "unknown"));
  await db.update(properties).set({ status: "sold" });
  assert.equal(await run(), 0);
  assert.equal(await count("cancelled"), 2);
});
