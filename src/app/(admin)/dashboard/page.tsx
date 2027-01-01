import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getOverview, getRecent } from "@/lib/features/dashboard/queries";
import { formatLabel } from "@/lib/features/properties/format";
import { requireAdmin } from "@/lib/auth";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const date = new Intl.DateTimeFormat("en-PG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Pacific/Port_Moresby",
});

async function Dashboard() {
  await requireAdmin();
  const [{ cards, lastCron }, recent] = await Promise.all([
    getOverview(),
    getRecent(),
  ]);

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Last daily job: {lastCron ? date.format(lastCron) : "never"}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, value]) => (
          <li key={label}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {label}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-2xl font-semibold wrap-break-word">
                {value}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
      <div className="grid gap-8 xl:grid-cols-2">
        {recent.map(([title, rows]) => (
          <section key={title} className="grid min-w-0 content-start gap-2">
            <h2 className="font-semibold">{title}</h2>
            {rows.length === 0 ? (
              <p className="text-muted-foreground">Nothing yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="max-w-40 truncate">
                        {row.name}
                      </TableCell>
                      <TableCell className="max-w-48 truncate">
                        {row.detail}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {formatLabel(row.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>{date.format(row.at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function DashboardFallback() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard overview"
      className="grid gap-8"
    >
      {/* Overview heading */}
      <div className="grid gap-2">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>

      {/* Overview statistics cards */}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <li key={index}>
            <Card className="h-full">
              <CardHeader>
                <Skeleton className="h-4 w-28 max-w-full" />
              </CardHeader>

              <CardContent>
                <Skeleton className="h-8 w-20" />
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {/* Recent activity tables */}
      <div className="grid gap-8 xl:grid-cols-2">
        {Array.from({ length: 2 }).map((_, sectionIndex) => (
          <section
            key={sectionIndex}
            className="grid min-w-0 content-start gap-2"
          >
            {/* Section heading */}
            <Skeleton className="h-6 w-40 max-w-full" />

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                  <TableRow key={rowIndex}>
                    <TableCell>
                      <Skeleton className="h-4 w-24 max-w-full" />
                    </TableCell>

                    <TableCell>
                      <Skeleton className="h-4 w-32 max-w-full" />
                    </TableCell>

                    <TableCell>
                      <Skeleton className="h-5 w-20 max-w-full rounded-full" />
                    </TableCell>

                    <TableCell>
                      <Skeleton className="h-4 w-24 max-w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        ))}
      </div>

      {/* Accessible loading announcement */}
      <span className="sr-only">
        Loading dashboard statistics and recent activity...
      </span>
    </div>
  );
}

export default async function DashboardPage() {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <Dashboard />
    </Suspense>
  );
}
