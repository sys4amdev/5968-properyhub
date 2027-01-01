import { createHash, timingSafeEqual } from "node:crypto";
import { getDb } from "@/db";
import { activityLogs } from "@/db/schema";
import { cleanUp } from "@/lib/cleanup";
import { processQueue } from "@/lib/email/queue";

export const maxDuration = 300;

const digest = (value: string) => createHash("sha256").update(value).digest();

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response("Unauthorized", { status: 401 });
  }

  // One failing task must not stop the other.
  const [queue, cleanup] = await Promise.allSettled([
    processQueue(),
    cleanUp(),
  ]);
  const details = {
    sent: queue.status === "fulfilled" ? queue.value : null,
    queueOk: queue.status === "fulfilled",
    cleanupOk: cleanup.status === "fulfilled",
  };
  for (const result of [queue, cleanup])
    if (result.status === "rejected") console.error(result.reason);
  await getDb()
    .insert(activityLogs)
    .values({ action: "cron.completed", entityType: "system", details });
  return Response.json(details, {
    status: details.queueOk && details.cleanupOk ? 200 : 500,
  });
}
