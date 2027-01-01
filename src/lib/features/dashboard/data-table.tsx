import Link from "next/link";
import type { ReactNode } from "react";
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
import { PAGE_SIZE } from "./list";

type Props = {
  path: string;
  q: string;
  page: number;
  headers: string[];
  // Query PAGE_SIZE + 1 rows: the extra one shows that another page exists.
  rows: { id: string; cells: ReactNode[] }[];
};

export function DataTable({ path, q, page, headers, rows }: Props) {
  const link = (target: number) =>
    `${path}?${new URLSearchParams({ q, page: String(target) })}`;

  return (
    <div className="grid min-w-0 gap-3">
      <form action={path} className="flex max-w-sm gap-2">
        <Input
          key={q}
          name="q"
          defaultValue={q}
          aria-label="Search"
          placeholder="Search"
        />
        <Button type="submit" variant="outline">
          Search
        </Button>
      </form>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">Nothing found.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {headers.map((header) => (
                <TableHead key={header}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, PAGE_SIZE).map((row) => (
              <TableRow key={row.id}>
                {row.cells.map((cell, index) => (
                  <TableCell key={headers[index]} className="align-top">
                    {cell}
                  </TableCell>
                ))}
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
        {rows.length > PAGE_SIZE && (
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
