import { z } from "zod";
import { PROVINCES } from "@/lib/constants/property";
import { ALL_TYPES, STATUSES } from "./schema";

export const SORTS = ["newest", "oldest", "price_asc", "price_desc"] as const;

// Invalid or empty URL values are ignored rather than causing errors.
const optional = <T extends z.ZodType>(schema: T) =>
  schema.optional().catch(undefined);
const amount = optional(
  z.string().transform(Number).pipe(z.number().positive()),
);

const filterSchema = z.object({
  q: optional(z.string().trim().min(1).max(100)),
  status: optional(z.enum(STATUSES)),
  period: optional(z.enum(["week", "month", "year"])),
  category: optional(z.enum(["residential", "commercial", "land"])),
  type: optional(z.enum(ALL_TYPES)),
  province: optional(z.enum(PROVINCES)),
  min: amount,
  max: amount,
  sort: z.enum(SORTS).catch("newest"),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});

export type Filters = z.output<typeof filterSchema>;

// Sale prices and weekly, monthly or yearly rents are never compared with each other.
export const canUsePrice = ({
  status,
  period,
}: Pick<Filters, "status" | "period">) =>
  status === "for_sale" ||
  status === "sold" ||
  ((status === "for_lease" || status === "leased") && !!period);

export function parseFilters(
  params: Record<string, string | string[] | undefined>,
): Filters {
  const filters = filterSchema.parse(params);
  if (canUsePrice(filters)) return filters;
  return {
    ...filters,
    min: undefined,
    max: undefined,
    sort: filters.sort.startsWith("price") ? "newest" : filters.sort,
  };
}

export const hasFilters = (filters: Filters) =>
  Object.entries(filters).some(
    ([key, value]) => key !== "sort" && key !== "page" && value !== undefined,
  );

export function pageHref(filters: Filters, page: number) {
  const entries = Object.entries({ ...filters, page }).filter(
    ([, value]) => value !== undefined,
  );
  return `/?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))}`;
}
