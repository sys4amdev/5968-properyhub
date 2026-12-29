import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: ["/dashboard/:path*", "/sign-in/:path*", "/no-access"],
};
