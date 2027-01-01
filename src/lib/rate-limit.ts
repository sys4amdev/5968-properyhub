import "server-only";
import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

// Fixed one-hour window. Keys are hashed so IP addresses are never stored.
export async function isAllowed(
  action: string,
  visitor: string,
  limit: number,
  db = getDb(),
) {
  const secret = process.env.TOKEN_SECRET;
  if (!secret) throw new Error("TOKEN_SECRET is not set");
  const key = createHmac("sha256", secret)
    .update(`${action}:${visitor}`)
    .digest("hex");
  const expired = sql`${rateLimits.windowStart} < now() - interval '1 hour'`;

  const [row] = await db
    .insert(rateLimits)
    .values({ key })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${expired} then now() else ${rateLimits.windowStart} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= limit;
}
