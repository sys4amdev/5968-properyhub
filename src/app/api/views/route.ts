import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { ADMIN_COOKIE, VISITOR_COOKIE } from "@/lib/constants/cookies";
import { recordView } from "@/lib/features/properties/views";
import { isAllowed } from "@/lib/rate-limit";

const schema = z.object({ propertyId: z.uuid() });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get("host")
  ) {
    return new Response(null, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  const jar = await cookies();
  if (jar.has(ADMIN_COOKIE)) return new Response(null, { status: 204 });

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!(await isAllowed("view", ip, 100)))
    return new Response(null, { status: 429 });

  let visitor = jar.get(VISITOR_COOKIE)?.value;
  if (!visitor) {
    visitor = randomUUID();
    jar.set(VISITOR_COOKIE, visitor, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  await recordView(
    parsed.data.propertyId,
    createHash("sha256").update(visitor).digest("hex"),
  );
  return new Response(null, { status: 204 });
}
