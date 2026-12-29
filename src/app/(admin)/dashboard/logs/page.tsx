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

export default async function ActivityLogsPage() {
  await requireAdmin();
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

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Activity Logs</h1>
      {logs.length === 0 ? (
        <p className="text-muted-foreground">No activity yet.</p>
      ) : (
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
      )}
    </div>
  );
}
