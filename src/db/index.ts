import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const createDb = () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // The Supabase transaction pooler does not support prepared statements.
  return drizzle(postgres(url, { prepare: false, max: 5, idle_timeout: 20 }), {
    schema,
    casing: "snake_case",
  });
};

const cache = globalThis as unknown as { db?: ReturnType<typeof createDb> };

export const getDb = () => (cache.db ??= createDb());
