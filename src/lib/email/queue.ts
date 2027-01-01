import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { EMAIL_LIMITS } from "@/lib/constants/email";
import { getDb } from "@/db";
import {
  notificationJobs,
  properties,
  propertyImages,
  settings,
  subscriptions,
} from "@/db/schema";
import { listingEmail } from "./listing";
import { deliver } from "./send";

// Cancels jobs that must no longer be sent, and closes jobs left behind by a stopped run.
export async function tidyQueue(db = getDb()) {
  await db.execute(sql`
    update notification_jobs j set status = 'cancelled', updated_at = now()
    from properties p, subscriptions s
    where p.id = j.property_id and s.id = j.subscription_id and j.status in ('queued', 'failed')
      and (j.created_at < now() - interval '7 days' or not p.is_published or p.archived_at is not null
        or p.status not in ('for_sale', 'for_lease') or s.status <> 'active')`);
  await db.execute(sql`
    update notification_jobs set status = 'unknown', updated_at = now()
    where status = 'sending' and updated_at < now() - interval '15 minutes'`);
}

// Takes one job atomically, so two runs never send the same one.
async function claim(db: ReturnType<typeof getDb>) {
  const [job] = await db
    .update(notificationJobs)
    .set({
      status: "sending",
      attempts: sql`${notificationJobs.attempts} + 1`,
      firstAttemptAt: sql`coalesce(${notificationJobs.firstAttemptAt}, now())`,
    })
    .where(
      eq(
        notificationJobs.id,
        sql`(
      select id from notification_jobs
      where status = 'queued' or (status = 'failed' and attempts < 3 and updated_at < date_trunc('day', now(), 'UTC'))
      order by created_at, id limit 1 for update skip locked)`,
      ),
    )
    .returning();
  return job;
}

export async function processQueue(
  db = getDb(),
  send = deliver,
  pauseMs = 250,
) {
  await tidyQueue(db);
  let sent = 0;

  for (let i = 0; i < EMAIL_LIMITS.dailyNotifications; i++) {
    const [site] = await db
      .select({ on: settings.notifyNewListings })
      .from(settings)
      .limit(1);
    if (!site?.on) break;
    const job = await claim(db);
    if (!job) break;
    const finish = (
      status: "queued" | "sent" | "failed" | "unknown",
      lastError: string | null = null,
    ) =>
      db
        .update(notificationJobs)
        .set({ status, lastError })
        .where(eq(notificationJobs.id, job.id));

    const [row] = await db
      .select({
        property: properties,
        email: subscriptions.email,
        imageUrl: propertyImages.url,
      })
      .from(properties)
      .innerJoin(subscriptions, eq(subscriptions.id, job.subscriptionId))
      .leftJoin(
        propertyImages,
        and(
          eq(propertyImages.propertyId, properties.id),
          eq(propertyImages.isPrimary, true),
        ),
      )
      .where(eq(properties.id, job.propertyId));

    const email = {
      to: row.email,
      type: "notification",
      propertyId: job.propertyId,
      // A new attempt only follows a clear rejection, so it may use a new key.
      idempotencyKey: `${job.id}-${job.attempts}`,
      ...listingEmail(row.property, row.imageUrl, job.subscriptionId),
    };
    let outcome = await send(email);
    // One immediate retry with the same key: the provider will not send it twice.
    if (outcome === "unknown")
      outcome = (await send(email)) === "accepted" ? "accepted" : "unknown";

    if (outcome === "accepted") {
      await finish("sent");
      sent++;
    } else if (outcome === "busy" || outcome === "no_budget") {
      await finish("queued", "Waiting for email allowance");
      break;
    } else {
      await finish(outcome === "rejected" ? "failed" : "unknown", outcome);
    }
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
  return sent;
}
