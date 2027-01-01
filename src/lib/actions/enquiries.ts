"use server";

import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { getDb } from "@/db";
import { enquiries, properties, settings } from "@/db/schema";
import {
  enquirySchema,
  type EnquiryInput,
} from "@/lib/features/enquiries/schema";
import { sendEmail } from "@/lib/email/send";
import { isAllowed } from "@/lib/rate-limit";

type Result = { ok: boolean; message: string };
const fail = (message: string): Result => ({ ok: false, message });
const thanks: Result = {
  ok: true,
  message: "Thank you. We have received your message.",
};

async function check(action: string, input: EnquiryInput) {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { result: fail(parsed.error.issues[0].message) };
  if (parsed.data.website) return { result: thanks }; // Bots get no hint.

  const ip =
    (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!(await isAllowed(action, ip, 5)))
    return { result: fail("Too many messages. Please try again later.") };
  return { data: parsed.data };
}

const format = ({ name, email, phone, message }: EnquiryInput) =>
  `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\n\n${message}`;

export async function sendEnquiry(
  input: EnquiryInput,
  propertyId: string,
  submissionId: string,
): Promise<Result> {
  if (
    !z.uuid().safeParse(propertyId).success ||
    !z.uuid().safeParse(submissionId).success
  )
    return fail("Invalid request");
  const { data, result } = await check("enquiry", input);
  if (!data) return result;

  const db = getDb();
  const [property] = await db
    .select({ title: properties.title })
    .from(properties)
    .where(
      and(
        eq(properties.id, propertyId),
        eq(properties.isPublished, true),
        isNull(properties.archivedAt),
      ),
    );
  if (!property) return fail("This property is no longer available.");

  const { name, email, phone, message } = data;
  const [created] = await db
    .insert(enquiries)
    .values({ submissionId, propertyId, name, email, phone, message })
    .onConflictDoNothing({ target: enquiries.submissionId })
    .returning({ id: enquiries.id });

  // A retry of a stored enquiry sends nothing, and an email failure does not lose it.
  if (created) {
    const [site] = await db.select().from(settings).limit(1);
    const to = site?.agentEmail ?? site?.email;
    if (to) {
      await sendEmail({
        to,
        type: "enquiry",
        propertyId,
        replyTo: email,
        subject: `Enquiry: ${property.title}`,
        text: format(data),
      });
    }
  }
  return thanks;
}

export async function sendContactMessage(input: EnquiryInput): Promise<Result> {
  const start = performance.now();

  try {
    const { data, result } = await check("contact", input);

    if (!data) return result;

    const dbStart = performance.now();

    const [site] = await getDb()
      .select({ email: settings.email })
      .from(settings)
      .limit(1);

    console.info(
      `[Contact] Database: ${(performance.now() - dbStart).toFixed(2)}ms`,
    );

    if (!site?.email) {
      return fail(
        "Your message could not be sent. Please call or WhatsApp us instead.",
      );
    }

    const emailStart = performance.now();

    const sent = await sendEmail({
      to: site.email,
      type: "contact",
      replyTo: data.email,
      subject: `Website message from ${data.name}`,
      text: format(data),
    });

    console.info(
      `[Contact] Email: ${(performance.now() - emailStart).toFixed(2)}ms`,
    );

    return sent
      ? thanks
      : fail(
          "Your message could not be sent. Please call or WhatsApp us instead.",
        );
  } catch (error) {
    console.error("[Contact] Submission failed:", error);

    return fail(
      "Something went wrong. Please try again or contact us directly.",
    );
  } finally {
    console.info(
      `[Contact] Total: ${(performance.now() - start).toFixed(2)}ms`,
    );
  }
}
