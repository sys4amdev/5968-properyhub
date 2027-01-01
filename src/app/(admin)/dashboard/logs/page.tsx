import { desc, eq, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { activityLogs, users } from "@/db/schema";
import { DataTable } from "@/lib/features/dashboard/data-table";
import { formatDate } from "@/lib/features/dashboard/format";
import { listParams, PAGE_SIZE } from "@/lib/features/dashboard/list";
import { requireAdmin } from "@/lib/auth";
import { Suspense } from "react";

type ActivityLogsSearchParams = PageProps<"/dashboard/logs">["searchParams"];

async function ActivityLogs({
  searchParams,
}: {
  searchParams: ActivityLogsSearchParams;
}) {
  await requireAdmin();
  const { q, page, like, offset } = listParams(await searchParams);
  const logs = await getDb()
    .select({
      id: activityLogs.id,
      action: activityLogs.action,
      username: users.username,
      createdAt: activityLogs.createdAt,
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .where(
      like
        ? or(ilike(activityLogs.action, like), ilike(users.username, like))
        : undefined,
    )
    .orderBy(desc(activityLogs.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset(offset);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Activity Logs</h1>
      <DataTable
        path="/dashboard/logs"
        q={q}
        page={page}
        headers={["When", "Admin", "Action"]}
        rows={logs.map((log) => ({
          id: log.id,
          cells: [
            formatDate(log.createdAt),
            log.username ?? "System",
            log.action,
          ],
        }))}
      />
    </div>
  );
}

function ActivityLogsLoading() {
  return (
    <div role="status" className="space-y-3">
      <div className="h-10 animate-pulse rounded-md bg-muted" />

      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
      ))}

      <span className="sr-only">Loading activity logs...</span>
    </div>
  );
}

export default function ActivityLogsPage({
  searchParams,
}: {
  searchParams: ActivityLogsSearchParams;
}) {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Activity Logs</h1>

      <Suspense fallback={<ActivityLogsLoading />}>
        <ActivityLogs searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
