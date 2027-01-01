import "server-only";
import { auth } from "@clerk/nextjs/server";
import { and, eq, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export const requireAdmin = cache(async () => {
  const { userId } = await auth();
  console.log("Clerk user ID:", userId);
  if (!userId) redirect("/sign-in");

  const [admin] = await getDb()
    .select()
    .from(users)
    .where(and(eq(users.clerkUserId, userId), isNull(users.deactivatedAt)));
  if (!admin) redirect("/no-access");
  return admin;
});
