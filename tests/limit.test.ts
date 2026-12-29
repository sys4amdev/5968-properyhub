import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { emailLogs } from "../src/db/schema";
import { reserveEmail } from "../src/lib/email/budget";
import { isAllowed } from "../src/lib/rate-limit";

async function testDb() {
  const client = new PGlite({ extensions: { pg_trgm } });
  const folder = "src/db/migrations";
  for (const file of readdirSync(folder)
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await client.exec(readFileSync(`${folder}/${file}`, "utf8"));
  }
  return drizzle(client, { casing: "snake_case" }) as unknown as NonNullable<
    Parameters<typeof reserveEmail>[1]
  >;
}

test("rate limit blocks after the limit, per visitor", async () => {
  process.env.TOKEN_SECRET = "test-only";
  const db = await testDb();
  assert.equal(await isAllowed("contact", "a", 2, db), true);
  assert.equal(await isAllowed("contact", "a", 2, db), true);
  assert.equal(await isAllowed("contact", "a", 2, db), false);
  assert.equal(await isAllowed("contact", "b", 2, db), true);
});

test("email budget stops at 100 a day", async () => {
  const db = await testDb();
  await db
    .insert(emailLogs)
    .values(
      Array.from({ length: 99 }, () => ({
        recipient: "a@example.com",
        type: "test",
      })),
    );
  assert.ok(
    await reserveEmail({ recipient: "a@example.com", type: "test" }, db),
  );
  assert.equal(
    await reserveEmail({ recipient: "a@example.com", type: "test" }, db),
    null,
  );
});
