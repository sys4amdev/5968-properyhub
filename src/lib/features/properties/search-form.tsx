import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { PROVINCES } from "@/lib/constants/property";
import { canUsePrice, SORTS, type Filters } from "./filters";
import { formatLabel } from "./format";
import { ALL_TYPES, STATUSES } from "./schema";

const sortLabels = {
  newest: "Newest",
  oldest: "Oldest",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
};

export function SearchForm({ filters }: { filters: Filters }) {
  const priced = canUsePrice(filters);
  const select = (
    name: "status" | "category" | "type" | "province" | "period",
    label: string,
    options: readonly string[],
  ) => (
    <div className="grid gap-1">
      <Label htmlFor={name}>{label}</Label>
      <NativeSelect id={name} name={name} defaultValue={filters[name] ?? ""}>
        <NativeSelectOption value="">Any</NativeSelectOption>
        {options.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {name === "province" ? option : formatLabel(option)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
  const price = (name: "min" | "max", label: string) => (
    <div className="grid gap-1">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type="number"
        min="1"
        inputMode="numeric"
        defaultValue={filters[name]}
      />
    </div>
  );

  return (
    // The key resets the fields when the URL changes.
    <Form
      key={JSON.stringify(filters)}
      action="/"
      role="search"
      className="grid gap-3"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1">
          <Label htmlFor="q">Keyword or location</Label>
          <Input
            id="q"
            name="q"
            type="search"
            maxLength={100}
            defaultValue={filters.q}
          />
        </div>
        {select("status", "Status", STATUSES)}
        {select("category", "Category", ["residential", "commercial", "land"])}
      </div>
      <details
        open={
          !!(
            filters.type ||
            filters.province ||
            filters.period ||
            filters.min ||
            filters.max
          )
        }
      >
        <summary className="cursor-pointer text-sm font-medium">
          More filters
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {select("type", "Type", ALL_TYPES)}
          {select("province", "Province", PROVINCES)}
          {select("period", "Lease period", ["week", "month", "year"])}
          {price("min", "Min price (PGK)")}
          {price("max", "Max price (PGK)")}
        </div>
      </details>
      {!priced && (
        <p className="text-sm text-muted-foreground">
          To filter or sort by price, choose For Sale or Sold, or choose For
          Lease or Leased with a lease period.
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <Label htmlFor="sort">Sort by</Label>
          <NativeSelect id="sort" name="sort" defaultValue={filters.sort}>
            {SORTS.map((sort) => (
              <NativeSelectOption key={sort} value={sort}>
                {sortLabels[sort]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <Button type="submit">Search</Button>
        <Button
          nativeButton={false}
          variant="outline"
          render={<Link href="/">Clear</Link>}
        />
      </div>
    </Form>
  );
}
