"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { comments, properties } from "@/db/schema";
import {
  commentSchema,
  subscriberSchema,
  type VisitorInput,
} from "@/lib/features/subscriptions/schema";
import {
  confirmToken,
  requestSubscription,
  unsubscribeByToken,
} from "@/lib/features/subscriptions/service";
import { isAllowed } from "@/lib/rate-limit";

type Result = { ok: boolean; message: string };

const messages = {
  sent: "Check your email and confirm your subscription within 48 hours.",
  active: "You are already subscribed.",
  failed:
    "We could not send the confirmation email. Please subscribe again later.",
};

// Saves the comment when a property ID is given, then starts the subscription.
export async function submitVisitor(
  input: VisitorInput,
  propertyId?: string,
): Promise<Result> {
  const parsed = (propertyId ? commentSchema : subscriberSchema).safeParse(
    input,
  );
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0].message };
  const { name, email, comment, website } = parsed.data;
  if (website) return { ok: true, message: "Thank you." };

  const ip =
    (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!(await isAllowed("visitor", ip, 5)))
    return { ok: false, message: "Too many requests. Please try again later." };

  let saved = "";
  if (propertyId) {
    if (!z.uuid().safeParse(propertyId).success)
      return { ok: false, message: "Invalid request" };
    const db = getDb();
    const [property] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.isPublished, true),
          isNull(properties.archivedAt),
        ),
      );
    if (!property)
      return { ok: false, message: "This property is no longer available." };
    await db
      .insert(comments)
      .values({ propertyId, name, email, body: comment });
    revalidatePath("/dashboard/comments");
    saved = "Your comment is waiting for approval. ";
  }

  // Limits confirmation emails to one address, whoever asks for them.
  const status = (await isAllowed("confirmation", email, 2))
    ? await requestSubscription(name, email).catch(() => "failed" as const)
    : "failed";
  return {
    ok: propertyId !== undefined || status !== "failed",
    message: saved + messages[status],
  };
}

export async function confirmSubscription(form: FormData) {
  const ok = await confirmToken(String(form.get("token")));
  redirect(`/subscribe/confirm?result=${ok ? "ok" : "invalid"}`);
}

export async function unsubscribe(form: FormData) {
  const ok = await unsubscribeByToken(String(form.get("token")));
  redirect(`/unsubscribe?result=${ok ? "ok" : "invalid"}`);
}
