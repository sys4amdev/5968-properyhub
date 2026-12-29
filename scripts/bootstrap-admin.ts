import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import { users } from "../src/db/schema";

async function main() {
  const [clerkUserId, username] = process.argv.slice(2);
  const url = process.env.DATABASE_MIGRATION_URL;
  if (!clerkUserId?.startsWith("user_") || !username || !url) {
    throw new Error(
      "Usage: pnpm admin:bootstrap <clerkUserId> <username> (needs DATABASE_MIGRATION_URL)",
    );
  }

  const client = postgres(url, { max: 1 });
  try {
    await drizzle(client, { casing: "snake_case" }).transaction(async (tx) => {
      // Blocks a second bootstrap running at the same time.
      await tx.execute(sql`lock table ${users} in exclusive mode`);
      if ((await tx.$count(users)) > 0)
        throw new Error("An Admin already exists");
      await tx.insert(users).values({ clerkUserId, username });
    });
    console.log(`Admin "${username}" created`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
