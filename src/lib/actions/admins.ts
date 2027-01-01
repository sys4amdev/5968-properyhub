"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { activityLogs, users } from "@/db/schema";
import {
  adminSchema,
  type AdminInput,
} from "@/lib/features/dashboard/admin-schema";
import { requireAdmin } from "@/lib/auth";

type Result = { error?: string };

export async function createAdmin(input: AdminInput): Promise<Result> {
  const actor = await requireAdmin();
  const parsed = adminSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const clerk = await clerkClient();
  let clerkUserId: string;
  try {
    clerkUserId = (await clerk.users.createUser(parsed.data)).id;
  } catch (error) {
    const message = isClerkAPIResponseError(error)
      ? error.errors[0]?.longMessage
      : undefined;
    return { error: message ?? "Could not create the Admin" };
  }

  try {
    await getDb().transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({ clerkUserId, username: parsed.data.username })
        .returning({ id: users.id });
      await tx.insert(activityLogs).values({
        userId: actor.id,
        action: "admin.created",
        entityType: "user",
        entityId: created.id,
      });
    });
  } catch (error) {
    console.error("Admin insert failed", error);
    await clerk.users.deleteUser(clerkUserId);
    return {
      error: "Could not save the Admin. A removed username cannot be reused.",
    };
  }

  revalidatePath("/dashboard/admins");
  return {};
}

export async function removeAdmin(id: string): Promise<Result> {
  const actor = await requireAdmin();
  if (!z.uuid().safeParse(id).success || id === actor.id) {
    return { error: "You cannot remove this Admin" };
  }

  const target = await getDb().transaction(async (tx) => {
    // Serialises removals: two Admins cannot remove each other, so one always remains.
    await tx.execute(sql`select pg_advisory_xact_lock(5968)`);
    const [current] = await tx
      .select()
      .from(users)
      .where(eq(users.id, actor.id));
    if (!current || current.deactivatedAt) return null;

    const [found] = await tx.select().from(users).where(eq(users.id, id));
    if (!found) return null;
    if (!found.deactivatedAt) {
      await tx
        .update(users)
        .set({ deactivatedAt: new Date() })
        .where(eq(users.id, id));
      await tx.insert(activityLogs).values({
        userId: actor.id,
        action: "admin.removed",
        entityType: "user",
        entityId: id,
      });
    }
    return found;
  });
  if (!target) return { error: "Admin could not be removed" };

  revalidatePath("/dashboard/admins");
  try {
    await (await clerkClient()).users.deleteUser(target.clerkUserId);
  } catch (error) {
    console.error("Clerk deletion failed", error);
    return { error: "Access removed, but Clerk deletion failed. Retry it." };
  }
  return {};
}
