import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { comments } from "@/db/schema";

export async function CommentList({ propertyId }: { propertyId: string }) {
  await connection();
  // Email addresses are never selected for public pages.
  const rows = await getDb()
    .select({ id: comments.id, name: comments.name, body: comments.body })
    .from(comments)
    .where(
      and(eq(comments.propertyId, propertyId), eq(comments.status, "approved")),
    )
    .orderBy(desc(comments.createdAt))
    .limit(50);

  if (!rows.length)
    return <p className="text-muted-foreground">No comments yet.</p>;
  return (
    <ul className="grid gap-4">
      {rows.map((row) => (
        <li key={row.id} className="border-b pb-3">
          <p className="font-medium">{row.name}</p>
          <p className="whitespace-pre-line">{row.body}</p>
        </li>
      ))}
    </ul>
  );
}
