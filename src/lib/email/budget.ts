import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { EMAIL_LIMITS } from "@/lib/constants/email";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";

type Entry = { recipient: string; type: string; propertyId?: string };
const since = (unit: "day" | "month") =>
  sql`${emailLogs.createdAt} >= date_trunc(${sql.raw(`'${unit}'`)}, now(), 'UTC')`;
const counted = ne(emailLogs.status, "released");

export const emailsToday = (db = getDb()) =>
  db.$count(emailLogs, and(counted, since("day")));

// Returns a log ID when there is allowance left, otherwise null. Days and months are UTC.
export function reserveEmail(entry: Entry, db = getDb()) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(5969)`);
    const count = (unit: "day" | "month", type?: string) =>
      tx.$count(
        emailLogs,
        and(counted, since(unit), type ? eq(emailLogs.type, type) : undefined),
      );

    if (
      (await count("day")) >= EMAIL_LIMITS.daily ||
      (await count("month")) >= EMAIL_LIMITS.monthly
    )
      return null;
    if (
      entry.type === "notification" &&
      ((await count("day", "notification")) >=
        EMAIL_LIMITS.dailyNotifications ||
        (await count("month", "notification")) >=
          EMAIL_LIMITS.monthlyNotifications)
    )
      return null;

    const [log] = await tx
      .insert(emailLogs)
      .values(entry)
      .returning({ id: emailLogs.id });
    return log.id;
  });
}
