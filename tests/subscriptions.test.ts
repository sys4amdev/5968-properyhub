import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import {
  confirmToken,
  requestSubscription,
  unsubscribeByToken,
} from "../src/lib/features/subscriptions/service";
import { unsubscribeToken } from "../src/lib/features/subscriptions/token";
import { subscriptions } from "../src/db/schema";

test("double opt-in and unsubscribe", async () => {
  process.env.TOKEN_SECRET = "test-only";
  const client = new PGlite({ extensions: { pg_trgm } });
  for (const file of readdirSync("src/db/migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await client.exec(readFileSync(`src/db/migrations/${file}`, "utf8"));
  }
  const db = drizzle(client, {
    casing: "snake_case",
  }) as unknown as NonNullable<Parameters<typeof requestSubscription>[2]>;
  let token = "";
  const send: NonNullable<Parameters<typeof requestSubscription>[3]> = async ({
    text,
  }) => {
    token = /token=([\w-]+)/.exec(text)?.[1] ?? "";
    return true;
  };
  const request = () => requestSubscription("Ann", "ann@example.com", db, send);

  assert.equal(await request(), "sent");
  assert.equal(await confirmToken("wrong", db), false);
  assert.equal(await confirmToken(token, db), true);
  assert.equal(await confirmToken(token, db), false);
  assert.equal(await request(), "active");

  const [row] = await db.select().from(subscriptions);
  assert.equal(await unsubscribeByToken(`${row.id}.forged`, db), false);
  assert.equal(await unsubscribeByToken(unsubscribeToken(row.id), db), true);
  assert.equal(await request(), "sent");

  await db.update(subscriptions).set({ confirmExpiresAt: new Date(0) });
  assert.equal(await confirmToken(token, db), false);
});
