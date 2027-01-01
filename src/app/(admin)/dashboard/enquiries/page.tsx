import { desc, eq, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import { enquiries, properties } from "@/db/schema";
import { EnquiryStatus } from "@/lib/features/dashboard/action-controls";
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

type EnquiriesSearchParams = PageProps<"/dashboard/enquiries">["searchParams"];

async function Enquiries({
  searchParams,
}: {
  searchParams: EnquiriesSearchParams;
}) {
  await requireAdmin();
  const { q, page, like, offset } = listParams(await searchParams);
  const rows = await getDb()
    .select({ enquiry: enquiries, property: properties.title })
    .from(enquiries)
    .leftJoin(properties, eq(enquiries.propertyId, properties.id))
    .where(
      like
        ? or(
            ilike(enquiries.name, like),
            ilike(enquiries.email, like),
            ilike(properties.title, like),
          )
        : undefined,
    )
    .orderBy(desc(enquiries.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset(offset);

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Enquiries</h1>
      <DataTable
        path="/dashboard/enquiries"
        q={q}
        page={page}
        headers={["From", "Message", "Status", "Date"]}
        rows={rows.map(({ enquiry, property }) => ({
          id: enquiry.id,
          cells: [
            <div key="from">
              {enquiry.name}
              <br />
              <a className="underline" href={`mailto:${enquiry.email}`}>
                {enquiry.email}
              </a>
              <br />
              {enquiry.phone}
            </div>,
            <div
              key="message"
              className="max-w-md min-w-48 whitespace-pre-wrap"
            >
              <p className="font-medium">{property ?? "Deleted property"}</p>
              {enquiry.message}
            </div>,
            <EnquiryStatus
              key="status"
              id={enquiry.id}
              status={enquiry.status}
            />,
            formatDate(enquiry.createdAt),
          ],
        }))}
      />
    </div>
  );
}

function EnquiriesFallback() {
  return (
    <div role="status" aria-label="Loading enquiries" className="grid gap-4">
      {/* Page heading */}
      <Skeleton className="h-8 w-36" />

      {/* Search controls */}
      <div className="flex w-full max-w-md items-center gap-2">
        <Skeleton className="h-10 min-w-0 flex-1 rounded-md" />
        <Skeleton className="h-10 w-20 shrink-0 rounded-md" />
      </div>

      {/* Enquiries table */}
      <div className="w-full overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {Array.from({ length: 5 }).map((_, index) => (
              <TableRow key={index}>
                {/* Sender details */}
                <TableCell>
                  <div className="grid min-w-32 gap-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </TableCell>

                {/* Enquiry message */}
                <TableCell>
                  <div className="grid min-w-48 gap-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </TableCell>

                {/* Status control */}
                <TableCell>
                  <Skeleton className="h-9 w-28 rounded-md" />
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
      <span className="sr-only">Loading enquiries and pagination...</span>
    </div>
  );
}

export default function EnquiriesPage({
  searchParams,
}: {
  searchParams: EnquiriesSearchParams;
}) {
  return (
    <Suspense fallback={<EnquiriesFallback />}>
      <Enquiries searchParams={searchParams} />
    </Suspense>
  );
}
