import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";
import { reserveEmail } from "./budget";

export type Email = {
  to: string;
  type: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  propertyId?: string;
  idempotencyKey?: string;
};
export type Outcome =
  | "accepted"
  | "rejected"
  | "unknown"
  | "busy"
  | "no_budget";

export async function deliver(email: Email): Promise<Outcome> {
  const { to, type, subject, text, html, replyTo, propertyId, idempotencyKey } =
    email;
  const id = await reserveEmail({ recipient: to, type, propertyId });
  if (!id) return "no_budget";

  let outcome: Outcome = "unknown";
  let update: Partial<typeof emailLogs.$inferInsert> = {
    status: "failed",
    error: "No response from provider",
  };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey ?? id,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        text,
        html,
        reply_to: replyTo,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await response.json()) as { id?: string; message?: string };
    if (response.ok) {
      outcome = "accepted";
      update = { status: "accepted", providerRef: body.id, sentAt: new Date() };
    } else {
      // 429 means a rate or quota limit: nothing was sent.
      outcome =
        response.status === 429
          ? "busy"
          : response.status < 500
            ? "rejected"
            : "unknown";
      update = {
        status: outcome === "busy" ? "released" : "failed",
        error: body.message ?? `HTTP ${response.status}`,
      };
    }
  } catch {
    // The request may or may not have arrived, so the outcome stays unknown.
  }
  await getDb().update(emailLogs).set(update).where(eq(emailLogs.id, id));
  return outcome;
}

// Resolves to true only when the provider accepts the message. Never throws.
export async function sendEmail(email: Email) {
  try {
    return (await deliver(email)) === "accepted";
  } catch (error) {
    console.error("Email failed", error);
    return false;
  }
}
