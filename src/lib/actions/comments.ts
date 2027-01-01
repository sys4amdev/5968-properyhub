"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { activityLogs, comments } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

const schema = z.object({
  id: z.uuid(),
  action: z.enum(["approve", "delete"]),
});

export async function moderateComment(
  input: z.input<typeof schema>,
): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Invalid request" };
  const { id, action } = parsed.data;

  await getDb().transaction(async (tx) => {
    const rows =
      action === "approve"
        ? await tx
            .update(comments)
            .set({ status: "approved" })
            .where(eq(comments.id, id))
            .returning({ id: comments.id })
        : await tx
            .delete(comments)
            .where(eq(comments.id, id))
            .returning({ id: comments.id });
    if (!rows.length) return;
    await tx
      .insert(activityLogs)
      .values({
        userId: admin.id,
        action: `comment.${action}`,
        entityType: "comment",
        entityId: id,
      });
  });
  revalidatePath("/dashboard/comments");
  return {};
}
