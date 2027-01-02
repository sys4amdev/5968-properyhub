import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  hasFilters,
  pageHref,
  parseFilters,
} from "@/lib/features/properties/filters";
import { PropertyGrid } from "@/lib/features/properties/property-grid";
import { listProperties, PAGE_SIZE } from "@/lib/features/properties/queries";
import { SearchForm } from "@/lib/features/properties/search-form";
import { getSettings } from "@/lib/features/settings/queries";
import { pageMetadata } from "@/lib/seo/metadata";

// Filtered and re-sorted views are not indexed. Each plain page is its own canonical.
export async function generateMetadata({ searchParams }: PageProps<"/">) {
  const filters = parseFilters(await searchParams);
  const filtered = hasFilters(filters) || filters.sort !== "newest";
  const path = filters.page > 1 ? `/?page=${filters.page}` : "/";
  const metadata = await pageMetadata({ path: filtered ? undefined : path });
  return filtered
    ? { ...metadata, robots: { index: false, follow: true } }
    : metadata;
}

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
  const filters = parseFilters(await searchParams);
  const { page } = filters;
  const [{ items, total, featured }, site] = await Promise.all([
    listProperties(filters),
    getSettings(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      {site?.homepageIntro && (
        <p className="text-muted-foreground">{site.homepageIntro}</p>
      )}
      <SearchForm filters={filters} />
      {featured.length > 0 && (
        <section className="grid gap-4">
          <h2 className="text-xl font-semibold">Featured</h2>
          <PropertyGrid items={featured} />
        </section>
      )}
      <section className="grid gap-4">
        <h2 className="text-xl font-semibold" aria-live="polite">
          {total} {total === 1 ? "property" : "properties"}
        </h2>
        {items.length ? (
          <PropertyGrid items={items} />
        ) : (
          <p className="text-muted-foreground">
            No properties match your search.
          </p>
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
              render={<Link href={pageHref(filters, page - 1)}>Previous</Link>}
            />
          )}
          <span className="text-sm">
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Button
              nativeButton={false}
              variant="outline"
              render={<Link href={pageHref(filters, page + 1)}>Next</Link>}
            />
          )}
        </nav>
      )}
    </>
  );
}
