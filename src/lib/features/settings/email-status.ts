import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { notificationJobs, settings } from "@/db/schema";
import { emailsToday } from "@/lib/email/budget";

export async function emailStatus() {
  const db = getDb();
  const [[site], today, queued] = await Promise.all([
    db.select({ on: settings.notifyNewListings }).from(settings).limit(1),
    emailsToday(db),
    db.$count(notificationJobs, eq(notificationJobs.status, "queued")),
  ]);
  return { on: site?.on ?? false, today, queued };
}
