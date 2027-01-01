import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/constants/cookies";

const isDashboard = createRouteMatcher(["/dashboard(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (!isDashboard(request)) return;
  await auth.protect();

  const response = NextResponse.next();
  response.cookies.set(ADMIN_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
});

export const config = {
  matcher: ["/dashboard/:path*", "/sign-in/:path*", "/no-access"],
};
