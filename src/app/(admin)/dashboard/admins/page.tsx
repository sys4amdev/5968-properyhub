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
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

async function AdminUsers() {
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

function AdminUsersLoading() {
  return (
    <div role="status" className="grid gap-6">
      {/* Page heading */}
      <Skeleton className="h-8 w-40" />

      {/* Admin users table */}
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                <TableCell>
                  <Skeleton className="h-4 w-28 max-w-full" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-5 w-24 max-w-full rounded-full" />
                </TableCell>

                <TableCell>
                  <Skeleton className="h-9 w-24 max-w-full rounded-md" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add administrator form */}
      <div className="grid gap-4 rounded-lg border p-4">
        <Skeleton className="h-6 w-40" />

        <div className="grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full max-w-sm" />
        </div>

        <div className="grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full max-w-sm" />
        </div>

        <Skeleton className="h-10 w-32" />
      </div>

      <span className="sr-only">Loading admin users...</span>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminUsersLoading />}>
      <AdminUsers />
    </Suspense>
  );
}
