import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { properties } from "@/db/schema";
import type { Filters } from "./filters";

export const isPublic = and(
  eq(properties.isPublished, true),
  isNull(properties.archivedAt),
);

export function searchClauses({
  q,
  status,
  period,
  category,
  type,
  province,
  min,
  max,
  sort,
}: Filters) {
  const like = q && `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  // A range starts at its minimum and ends at its maximum. "On Request" has neither.
  const low = sql`coalesce(${properties.price}, ${properties.minPrice})`;
  const high = sql`coalesce(${properties.price}, ${properties.maxPrice})`;

  const where = and(
    isPublic,
    like
      ? or(
          ...[
            properties.title,
            properties.description,
            properties.address,
            properties.city,
            properties.province,
          ].map((column) => ilike(column, like)),
        )
      : undefined,
    status && eq(properties.status, status),
    period && eq(properties.leasePeriod, period),
    category && eq(properties.category, category),
    type && eq(properties.type, type),
    province && eq(properties.province, province),
    min ? gte(high, min) : undefined,
    max ? lte(low, max) : undefined,
  );

  const newest = [desc(properties.publishedAt), desc(properties.id)];
  const orderBy =
    sort === "oldest"
      ? [asc(properties.publishedAt), asc(properties.id)]
      : sort === "price_asc"
        ? [sql`${low} asc nulls last`, ...newest]
        : sort === "price_desc"
          ? [sql`${low} desc nulls last`, ...newest]
          : newest;

  return { where, orderBy };
}
