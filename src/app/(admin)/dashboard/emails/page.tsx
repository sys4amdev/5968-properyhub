import { desc, eq, ilike, inArray } from "drizzle-orm";
import { resolveJob } from "@/lib/actions/manage";
import { getDb } from "@/db";
import {
  emailLogs,
  notificationJobs,
  properties,
  subscriptions,
} from "@/db/schema";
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

type EmailLogsSearchParams = PageProps<"/dashboard/emails">["searchParams"];

async function EmailLogs({
  searchParams,
}: {
  searchParams: EmailLogsSearchParams;
}) {
  await requireAdmin();
  const { q, page, like, offset } = listParams(await searchParams);
  const db = getDb();
  const [logs, problems] = await Promise.all([
    db
      .select({ log: emailLogs, property: properties.title })
      .from(emailLogs)
      .leftJoin(properties, eq(emailLogs.propertyId, properties.id))
      .where(like ? ilike(emailLogs.recipient, like) : undefined)
      .orderBy(desc(emailLogs.createdAt))
      .limit(PAGE_SIZE + 1)
      .offset(offset),
    db
      .select({
        id: notificationJobs.id,
        status: notificationJobs.status,
        email: subscriptions.email,
        property: properties.title,
      })
      .from(notificationJobs)
      .innerJoin(
        subscriptions,
        eq(subscriptions.id, notificationJobs.subscriptionId),
      )
      .innerJoin(properties, eq(properties.id, notificationJobs.propertyId))
      .where(inArray(notificationJobs.status, ["unknown", "failed"]))
      .orderBy(desc(notificationJobs.updatedAt))
      .limit(20),
  ]);

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Email Logs</h1>
      {problems.length > 0 && (
        <section className="grid gap-2">
          <h2 className="font-semibold">Needs a decision (latest 20)</h2>
          <ul className="grid gap-2">
            {problems.map((job) => (
              <li key={job.id} className="flex flex-wrap items-center gap-2">
                <span>
                  {job.email} · {job.property} · {job.status}
                </span>
                <ConfirmButton
                  label="Send again"
                  description="If the outcome is unknown, they may receive it twice."
                  action={resolveJob.bind(null, job.id, "queued")}
                />
                <ConfirmButton
                  label="Dismiss"
                  description="This email will not be sent."
                  action={resolveJob.bind(null, job.id, "cancelled")}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm text-muted-foreground">
        “Accepted” means the provider took the email. Delivery is not tracked.
      </p>
      <DataTable
        path="/dashboard/emails"
        q={q}
        page={page}
        headers={["Recipient", "Type", "Property", "Status", "Details", "Date"]}
        rows={logs.map(({ log, property }) => ({
          id: log.id,
          cells: [
            log.recipient,
            log.type,
            property ?? "—",
            log.status,
            log.error ?? log.providerRef ?? "—",
            formatDate(log.createdAt),
          ],
        }))}
      />
    </div>
  );
}

function EmailLogsFallback() {
  return (
    <div role="status" aria-label="Loading email logs" className="grid gap-6">
      {/* Page heading */}
      <Skeleton className="h-8 w-40" />

      {/* Notification jobs requiring attention */}
      <section className="grid gap-3">
        <Skeleton className="h-6 w-64 max-w-full" />

        <div className="grid gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-64 max-w-full" />

              <Skeleton className="h-9 w-28 rounded-md" />

              <Skeleton className="h-9 w-24 rounded-md" />
            </div>
          ))}
        </div>
      </section>

      {/* Email delivery information */}
      <Skeleton className="h-4 w-full max-w-lg" />

      {/* Search controls */}
      <div className="flex w-full max-w-md items-center gap-2">
        <Skeleton className="h-10 min-w-0 flex-1 rounded-md" />
        <Skeleton className="h-10 w-20 shrink-0 rounded-md" />
      </div>

      {/* Email logs table */}
      <div className="w-full overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recipient</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Property</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                {/* Recipient */}
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                </TableCell>

                {/* Email type */}
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>

                {/* Property */}
                <TableCell>
                  <Skeleton className="h-4 w-36" />
                </TableCell>

                {/* Status */}
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>

                {/* Error or provider reference */}
                <TableCell>
                  <Skeleton className="h-4 w-32" />
                </TableCell>

                {/* Date */}
                <TableCell>
                  <Skeleton className="h-4 w-28" />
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
      <span className="sr-only">
        Loading email logs and notification jobs...
      </span>
    </div>
  );
}

export default function EmailLogsPage({
  searchParams,
}: {
  searchParams: EmailLogsSearchParams;
}) {
  return (
    <Suspense fallback={<EmailLogsFallback />}>
      <EmailLogs searchParams={searchParams} />
    </Suspense>
  );
}
