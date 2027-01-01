"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { activityLogs, settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export async function setNewListingEmails(form: FormData) {
  const admin = await requireAdmin();
  const on = form.get("on") === "true";
  await getDb().transaction(async (tx) => {
    await tx
      .insert(settings)
      .values({ notifyNewListings: on })
      .onConflictDoUpdate({
        target: settings.singleton,
        set: { notifyNewListings: on, updatedAt: new Date() },
      });
    await tx
      .insert(activityLogs)
      .values({
        userId: admin.id,
        action: on ? "emails.enabled" : "emails.disabled",
        entityType: "settings",
      });
  });
  revalidatePath("/dashboard/settings");
}
