import "server-only";

import { sql } from "drizzle-orm";
import { EMAIL_LIMITS } from "@/lib/constants/email";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";

type Entry = {
  recipient: string;
  type: string;
  propertyId?: string;
};

export async function reserveEmail(
  entry: Entry,
  db = getDb(),
): Promise<string | null> {
  return db.transaction(async (tx) => {
    // Prevent concurrent reservations from exceeding the budget.
    await tx.execute(sql`select pg_advisory_xact_lock(5969)`);

    // Count daily and monthly usage in one database query.
    const result = await tx.execute(sql`
      SELECT
        COUNT(*) FILTER (
          WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
        )::int AS daily_count,

        COUNT(*) FILTER (
          WHERE created_at >= date_trunc('month', now() AT TIME ZONE 'UTC')
        )::int AS monthly_count

      FROM email_logs
      WHERE status <> 'released'
        AND created_at >= date_trunc('month', now() AT TIME ZONE 'UTC')
    `);

    const counts = result[0] as {
      daily_count: number;
      monthly_count: number;
    };

    if (
      counts.daily_count >= EMAIL_LIMITS.daily ||
      counts.monthly_count >= EMAIL_LIMITS.monthly
    ) {
      return null;
    }

    const [log] = await tx
      .insert(emailLogs)
      .values(entry)
      .returning({ id: emailLogs.id });

    return log?.id ?? null;
  });
}
