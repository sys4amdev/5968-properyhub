import { clerkClient } from "@clerk/nextjs/server";
import { asc } from "drizzle-orm";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { AddAdminForm } from "@/lib/features/dashboard/add-admin-form";
import { RemoveAdminButton } from "@/lib/features/dashboard/remove-admin-button";
import { requireAdmin } from "@/lib/auth";

export default async function AdminUsersPage() {
  const actor = await requireAdmin();
  const rows = await getDb().select().from(users).orderBy(asc(users.username));
  const clerk = await clerkClient();
  const { data } = await clerk.users.getUserList({ limit: 100 });
  const clerkIds = new Set(data.map((user) => user.id));
  const localIds = new Set(rows.map((row) => row.clerkUserId));
  const unlinked = data.filter((user) => !localIds.has(user.id));
  // Removed Admins stay listed only while their Clerk account still needs deleting.
  const visible = rows.filter(
    (row) => !row.deactivatedAt || clerkIds.has(row.clerkUserId),
  );

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Admin Users</h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.username}</TableCell>
              <TableCell>
                {!clerkIds.has(row.clerkUserId)
                  ? "Missing in Clerk"
                  : row.deactivatedAt
                    ? "Removal incomplete"
                    : "Active"}
              </TableCell>
              <TableCell>
                {row.id === actor.id ? (
                  "You"
                ) : (
                  <RemoveAdminButton id={row.id} username={row.username} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {unlinked.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Clerk accounts without dashboard access:{" "}
          {unlinked.map((user) => user.username ?? user.id).join(", ")}
        </p>
      )}
      <AddAdminForm />
    </div>
  );
}
