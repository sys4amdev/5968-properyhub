import { desc, ilike } from "drizzle-orm";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDb } from "@/db";
import { properties } from "@/db/schema";
import { formatLabel, formatPrice } from "@/lib/features/properties/format";
import { requireAdmin } from "@/lib/auth";

const SIZE = 20;

export default async function PropertiesPage({
  searchParams,
}: PageProps<"/dashboard/properties">) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const page = Math.min(
    Math.max(Math.trunc(Number(params.page)) || 1, 1),
    10000,
  );
  const where = q
    ? ilike(properties.title, `%${q.replace(/[\\%_]/g, "\\$&")}%`)
    : undefined;
  const rows = await getDb()
    .select()
    .from(properties)
    .where(where)
    .orderBy(desc(properties.updatedAt))
    .limit(SIZE + 1)
    .offset((page - 1) * SIZE);
  const link = (target: number) =>
    `/dashboard/properties?${new URLSearchParams({ q, page: String(target) })}`;

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Properties</h1>
        <Button
          nativeButton={false}
          render={<Link href="/dashboard/properties/new">Add property</Link>}
        />
      </div>
      <form className="flex max-w-sm gap-2">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search by title"
          aria-label="Search by title"
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">No properties found.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Visibility</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Price</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, SIZE).map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link
                    className="underline"
                    href={`/dashboard/properties/${row.id}`}
                  >
                    {row.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {row.archivedAt
                      ? "Archived"
                      : row.isPublished
                        ? "Published"
                        : "Draft"}
                  </Badge>
                </TableCell>
                <TableCell>{formatLabel(row.status)}</TableCell>
                <TableCell>{formatPrice(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <nav aria-label="Pagination" className="flex gap-2">
        {page > 1 && (
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href={link(page - 1)}>Previous</Link>}
          />
        )}
        {rows.length > SIZE && (
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href={link(page + 1)}>Next</Link>}
          />
        )}
      </nav>
    </div>
  );
}
