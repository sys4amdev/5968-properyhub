"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import {
  activityLogs,
  enquiries,
  notificationJobs,
  subscriptions,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
const uuid = z.uuid();

// Every management change: check the Admin, apply it, and log it together.
async function change(
  id: string,
  action: string,
  entityType: string,
  apply: (tx: Tx) => Promise<unknown>,
) {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { error: "Invalid request" };
  await getDb().transaction(async (tx) => {
    await apply(tx);
    await tx
      .insert(activityLogs)
      .values({ userId: admin.id, action, entityType, entityId: id });
  });
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function setEnquiryStatus(id: string, value: string) {
  const status = z.enum(enquiries.status.enumValues).safeParse(value);
  if (!status.success) return { error: "Invalid status" };
  return change(id, `enquiry.${status.data}`, "enquiry", (tx) =>
    tx
      .update(enquiries)
      .set({ status: status.data })
      .where(eq(enquiries.id, id)),
  );
}

export async function unsubscribeSubscriber(id: string) {
  return change(id, "subscriber.unsubscribed", "subscription", (tx) =>
    tx
      .update(subscriptions)
      .set({
        status: "unsubscribed",
        unsubscribedAt: new Date(),
        confirmTokenHash: null,
        confirmExpiresAt: null,
      })
      .where(eq(subscriptions.id, id)),
  );
}

export async function deleteSubscriber(id: string) {
  return change(id, "subscriber.deleted", "subscription", (tx) =>
    tx.delete(subscriptions).where(eq(subscriptions.id, id)),
  );
}

// An Admin decides about jobs whose outcome is unknown or that failed.
export async function resolveJob(id: string, decision: "queued" | "cancelled") {
  const status = z.enum(["queued", "cancelled"]).parse(decision);
  return change(id, `email.${status}`, "notification_job", (tx) =>
    tx
      .update(notificationJobs)
      .set({
        status,
        attempts: 0,
        lastError: null,
        ...(status === "queued" && { createdAt: new Date() }),
      })
      .where(
        and(
          eq(notificationJobs.id, id),
          inArray(notificationJobs.status, ["unknown", "failed"]),
        ),
      ),
  );
}
