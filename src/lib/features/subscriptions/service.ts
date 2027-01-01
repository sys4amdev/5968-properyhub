import "server-only";
import { and, eq, gt, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { subscriptions } from "@/db/schema";
import { sendEmail } from "@/lib/email/send";
import { hashToken, newToken, readUnsubscribeToken } from "./token";

// The email address must already be trimmed and lower case.
export async function requestSubscription(
  name: string,
  email: string,
  db = getDb(),
  send = sendEmail,
) {
  const token = newToken();
  const pending = {
    name,
    status: "pending" as const,
    confirmTokenHash: hashToken(token),
    confirmExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
  };
  // One statement: an active subscriber is never changed or duplicated.
  const [row] = await db
    .insert(subscriptions)
    .values({ email, ...pending })
    .onConflictDoUpdate({
      target: subscriptions.email,
      set: pending,
      setWhere: ne(subscriptions.status, "active"),
    })
    .returning({ id: subscriptions.id });
  if (!row) return "active";

  const link = `${process.env.NEXT_PUBLIC_APP_URL}/subscribe/confirm?token=${token}`;
  const sent = await send({
    to: email,
    replyTo: "info@5968investment.com",
    type: "confirmation",
    subject: "Confirm your 5968-PropertyHub subscription",
    text: `Confirm that you want emails about new properties:\n${link}\n\nThe link expires in 48 hours. If you did not ask for this, ignore this email.`,
  });
  return sent ? "sent" : "failed";
}

export async function confirmToken(token: string, db = getDb()) {
  const rows = await db
    .update(subscriptions)
    .set({
      status: "active",
      confirmedAt: new Date(),
      unsubscribedAt: null,
      confirmTokenHash: null,
      confirmExpiresAt: null,
    })
    .where(
      and(
        eq(subscriptions.confirmTokenHash, hashToken(token)),
        eq(subscriptions.status, "pending"),
        gt(subscriptions.confirmExpiresAt, new Date()),
      ),
    )
    .returning({ id: subscriptions.id });
  return rows.length > 0;
}

export async function unsubscribeByToken(token: string, db = getDb()) {
  const id = readUnsubscribeToken(token);
  if (!id) return false;
  const rows = await db
    .update(subscriptions)
    .set({
      status: "unsubscribed",
      unsubscribedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
    })
    .where(eq(subscriptions.id, id))
    .returning({ id: subscriptions.id });
  return rows.length > 0;
}
