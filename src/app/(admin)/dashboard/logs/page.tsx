import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { getDb } from "@/db";
import { activityLogs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

const date = new Intl.DateTimeFormat("en-PG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Pacific/Port_Moresby",
});

async function ActivityLogsTable() {
  // Verify administrator permissions before accessing logs.
  await requireAdmin();

  // Fetch the latest 50 activity logs.
  const logs = await getDb()
    .select({
      id: activityLogs.id,
      action: activityLogs.action,
      username: users.username,
      createdAt: activityLogs.createdAt,
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .orderBy(desc(activityLogs.createdAt))
    .limit(50);

  if (logs.length === 0) {
    return <p className="text-muted-foreground">No activity yet.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>When</TableHead>
          <TableHead>Admin</TableHead>
          <TableHead>Action</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {logs.map((log) => (
          <TableRow key={log.id}>
            <TableCell>{date.format(log.createdAt)}</TableCell>

            <TableCell>{log.username ?? "System"}</TableCell>

            <TableCell>{log.action}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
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

export default function ActivityLogsPage() {
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Activity Logs</h1>

      <Suspense fallback={<ActivityLogsLoading />}>
        <ActivityLogsTable />
      </Suspense>
    </div>
  );
}
