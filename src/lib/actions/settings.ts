"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { activityLogs, settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { settingsSchema } from "@/lib/features/settings/schema";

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
    await tx.insert(activityLogs).values({
      userId: admin.id,
      action: on ? "emails.enabled" : "emails.disabled",
      entityType: "settings",
    });
  });
  revalidatePath("/dashboard/settings");
}

export async function saveSettings(
  input: Record<string, string>,
): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { facebook, instagram, linkedin, ...text } = parsed.data;
  const values = {
    ...Object.fromEntries(
      Object.entries(text).map(([key, value]) => [key, value || null]),
    ),
    socialLinks: Object.fromEntries(
      Object.entries({ facebook, instagram, linkedin }).filter(
        ([, value]) => value,
      ),
    ) as Record<string, string>,
  };

  await getDb().transaction(async (tx) => {
    await tx
      .insert(settings)
      .values(values)
      .onConflictDoUpdate({
        target: settings.singleton,
        set: { ...values, updatedAt: new Date() },
      });
    await tx.insert(activityLogs).values({
      userId: admin.id,
      action: "settings.updated",
      entityType: "settings",
    });
  });
  revalidatePath("/", "layout");
  return {};
}
