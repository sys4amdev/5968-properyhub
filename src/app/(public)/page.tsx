import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PropertyGrid } from "@/lib/features/properties/property-grid";
import { listProperties, PAGE_SIZE } from "@/lib/features/properties/queries";
import { getSettings } from "@/lib/features/settings/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-semibold tracking-tight">Properties</h1>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Listings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Listings({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const requested = Number((await searchParams).page);
  const page =
    Number.isInteger(requested) && requested > 0 && requested < 10000
      ? requested
      : 1;
  const [{ items, total, featured }, site] = await Promise.all([
    listProperties(page),
    getSettings(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      {site?.homepageIntro && (
        <p className="text-muted-foreground">{site.homepageIntro}</p>
      )}
      {page === 1 && featured.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-xl font-semibold">Featured</h2>
          <PropertyGrid items={featured} />
        </section>
      )}
      <section className="grid gap-4">
        <h2 className="text-xl font-semibold">All listings</h2>
        {items.length ? (
          <PropertyGrid items={items} />
        ) : (
          <p className="text-muted-foreground">No properties found.</p>
        )}
      </section>
      {pages > 1 && (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-center gap-4"
        >
          {page > 1 && (
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href={`/?page=${page - 1}`}>Previous</Link>}
            />
          )}
          <span className="text-sm">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href={`/?page=${page + 1}`}>Next</Link>}
            />
          )}
        </nav>
      )}
    </>
  );
}
