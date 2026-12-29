import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { getDb } from "@/db";
import { settings } from "@/db/schema";

export const getSettings = cache(async () => {
  await connection();
  const [row] = await getDb().select().from(settings).limit(1);
  return row;
});
