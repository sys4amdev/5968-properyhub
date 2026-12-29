import "server-only";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";
import { reserveEmail } from "./budget";

type Email = {
  to: string;
  type: string;
  subject: string;
  text: string;
  replyTo: string;
  propertyId?: string;
};

export async function sendEmail({
  to,
  type,
  subject,
  text,
  replyTo,
  propertyId,
}: Email): Promise<boolean> {
  const totalStart = performance.now();

  try {
    // 1. Reserve email budget
    const reserveStart = performance.now();

    const id = await reserveEmail({
      recipient: to,
      type,
      propertyId,
    });

    console.info(
      `[Email] Reservation: ${(performance.now() - reserveStart).toFixed(2)}ms`,
    );

    if (!id) return false;

    // 2. Send email through Resend
    let update: Partial<typeof emailLogs.$inferInsert>;

    const providerStart = performance.now();

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": id,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to,
          subject,
          text,
          reply_to: replyTo,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      const providerMs = performance.now() - providerStart;

      const body = (await response.json().catch(() => ({}))) as {
        id?: string;
        message?: string;
      };

      update = response.ok
        ? {
            status: "accepted",
            providerRef: body.id,
            sentAt: new Date(),
          }
        : {
            status: "failed",
            error: body.message ?? `HTTP ${response.status}`,
          };

      console.info(
        `[Email] Resend: ${providerMs.toFixed(2)}ms (HTTP ${response.status})`,
      );
    } catch (error) {
      update = {
        status: "failed",
        error:
          error instanceof Error ? error.message : "No response from provider",
      };

      console.error("[Email] Provider error:", error);
    }

    // 3. Update email log
    const updateStart = performance.now();

    await getDb().update(emailLogs).set(update).where(eq(emailLogs.id, id));

    console.info(
      `[Email] Log update: ${(performance.now() - updateStart).toFixed(2)}ms`,
    );

    return update.status === "accepted";
  } catch (error) {
    console.error("[Email] Failed:", error);
    return false;
  } finally {
    console.info(
      `[Email] Total: ${(performance.now() - totalStart).toFixed(2)}ms`,
    );
  }
}
