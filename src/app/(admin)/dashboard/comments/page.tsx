import { Suspense } from "react";
import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { getDb } from "@/db";
import { comments, properties } from "@/db/schema";

import { ModerationButtons } from "@/lib/features/comments/moderation-buttons";
import { requireAdmin } from "@/lib/auth";

const SIZE = 20;

type CommentsSearchParams = PageProps<"/dashboard/comments">["searchParams"];

/**
 * Protected comments management content.
 *
 * Authentication, search parameters and database queries
 * execute inside the Suspense boundary.
 */
async function Comments({
  searchParams,
}: {
  searchParams: CommentsSearchParams;
}) {
  await requireAdmin();

  const params = await searchParams;

  // Validate pagination.
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;

  const page =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.min(Math.trunc(rawPage), 10000)
      : 1;

  // Fetch comments and associated property titles.
  const rows = await getDb()
    .select({
      id: comments.id,
      name: comments.name,
      email: comments.email,
      body: comments.body,
      status: comments.status,
      property: properties.title,
    })
    .from(comments)
    .innerJoin(properties, eq(comments.propertyId, properties.id))
    // Pending comments appear first.
    .orderBy(asc(comments.status), desc(comments.createdAt))
    .limit(SIZE + 1)
    .offset((page - 1) * SIZE);

  return (
    <div className="grid max-w-3xl gap-4">
      <h1 className="text-2xl font-semibold">Comments</h1>

      {rows.length === 0 && (
        <p className="text-muted-foreground">No comments.</p>
      )}

      <ul className="grid gap-4">
        {rows.slice(0, SIZE).map((row) => (
          <li key={row.id} className="grid gap-2 rounded-lg border p-4">
            <Badge variant="outline">
              {row.status === "pending" ? "Pending" : "Approved"}
            </Badge>

            <p className="text-sm text-muted-foreground">
              {row.name} · {row.email} · {row.property}
            </p>

            <p className="whitespace-pre-line">{row.body}</p>

            <ModerationButtons
              id={row.id}
              approved={row.status === "approved"}
            />
          </li>
        ))}
      </ul>

      <nav aria-label="Pagination" className="flex gap-2">
        {page > 1 && (
          <Button
            nativeButton={false}
            variant="outline"
            render={
              <Link href={`/dashboard/comments?page=${page - 1}`}>
                Previous
              </Link>
            }
          />
        )}

        {rows.length > SIZE && (
          <Button
            nativeButton={false}
            variant="outline"
            render={
              <Link href={`/dashboard/comments?page=${page + 1}`}>Next</Link>
            }
          />
        )}
      </nav>
    </div>
  );
}

function CommentLoading() {
  return (
    <div role="status" className="grid gap-4">
      <div className="h-8 w-64 animate-pulse rounded-md bg-muted" />

      <div className="h-12 animate-pulse rounded-md bg-muted" />

      <div className="grid gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>

      <span className="sr-only">Loading comment...</span>
    </div>
  );
}

/**
 * Page shell.
 */
export default function CommentsPage({
  searchParams,
}: PageProps<"/dashboard/comments">) {
  return (
    <Suspense fallback={<CommentLoading />}>
      <Comments searchParams={searchParams} />
    </Suspense>
  );
}
