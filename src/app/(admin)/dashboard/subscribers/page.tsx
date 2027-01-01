import { desc, ilike, or } from "drizzle-orm";
import { deleteSubscriber, unsubscribeSubscriber } from "@/lib/actions/manage";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/db";
import { subscriptions } from "@/db/schema";
import { ConfirmButton } from "@/lib/features/dashboard/action-controls";
import { DataTable } from "@/lib/features/dashboard/data-table";
import { formatDate } from "@/lib/features/dashboard/format";
import { listParams, PAGE_SIZE } from "@/lib/features/dashboard/list";
import { requireAdmin } from "@/lib/auth";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SubscribersSearchParams =
  PageProps<"/dashboard/subscribers">["searchParams"];

async function Subscribers({
  searchParams,
}: {
  searchParams: SubscribersSearchParams;
}) {
  await requireAdmin();
  const { q, page, like, offset } = listParams(await searchParams);
  const rows = await getDb()
    .select()
    .from(subscriptions)
    .where(
      like
        ? or(ilike(subscriptions.name, like), ilike(subscriptions.email, like))
        : undefined,
    )
    .orderBy(desc(subscriptions.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset(offset);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Subscribers</h1>
      <DataTable
        path="/dashboard/subscribers"
        q={q}
        page={page}
        headers={["Name", "Email", "Status", "Joined", "Actions"]}
        rows={rows.map((row) => ({
          id: row.id,
          cells: [
            row.name,
            row.email,
            <Badge key="status" variant="outline">
              {row.status}
            </Badge>,
            formatDate(row.createdAt),
            <div key="actions" className="flex gap-2">
              {row.status !== "unsubscribed" && (
                <ConfirmButton
                  label="Unsubscribe"
                  description="They will receive no more listing emails."
                  action={unsubscribeSubscriber.bind(null, row.id)}
                />
              )}
              <ConfirmButton
                label="Delete"
                description="Their details are removed permanently."
                action={deleteSubscriber.bind(null, row.id)}
              />
            </div>,
          ],
        }))}
      />
    </div>
  );
}

function SubscribersFallback() {
  return (
    <div role="status" aria-label="Loading subscribers" className="grid gap-4">
      {/* Page heading */}
      <Skeleton className="h-8 w-40" />

      {/* Search controls */}
      <div className="flex w-full max-w-md items-center gap-2">
        <Skeleton className="h-10 min-w-0 flex-1 rounded-md" />
        <Skeleton className="h-10 w-20 shrink-0 rounded-md" />
      </div>

      {/* Subscribers table */}
      <div className="w-full overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                {/* Subscriber name */}
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                </TableCell>

                {/* Email address */}
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                </TableCell>

                {/* Subscription status */}
                <TableCell>
                  <Skeleton className="h-5 w-24 rounded-full" />
                </TableCell>

                {/* Subscription date */}
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                </TableCell>

                {/* Action buttons */}
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-28 rounded-md" />
                    <Skeleton className="h-9 w-20 rounded-md" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination controls */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-9 w-24 rounded-md" />
        <Skeleton className="h-9 w-16 rounded-md" />
        <Skeleton className="h-9 w-20 rounded-md" />
      </div>

      {/* Screen reader announcement */}
      <span className="sr-only">Loading subscribers...</span>
    </div>
  );
}

export default function SubscribersPage({
  searchParams,
}: {
  searchParams: SubscribersSearchParams;
}) {
  return (
    <Suspense fallback={<SubscribersFallback />}>
      <Subscribers searchParams={searchParams} />
    </Suspense>
  );
}
