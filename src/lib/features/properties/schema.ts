import { z } from "zod";
import { PROPERTY_TYPES, PROVINCES } from "@/lib/constants/property";

export const STATUSES = [
  "for_sale",
  "for_lease",
  "sold",
  "leased",
  "under_maintenance",
] as const;
export const ALL_TYPES = [...new Set(Object.values(PROPERTY_TYPES).flat())];

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const text = z.string().trim();
const decimal = text
  .transform((v) => (v === "" ? null : Number(v)))
  .pipe(z.number("Enter a number").nullable());
const amount = decimal.pipe(
  z.number().nonnegative("Cannot be negative").max(999_999_999_999).nullable(),
);
const count = decimal.pipe(
  z.number().int("Use a whole number").min(0).max(1000).nullable(),
);
const url = (hosts: RegExp) =>
  text.refine(
    (v) =>
      !v ||
      (URL.canParse(v) &&
        v.startsWith("https://") &&
        hosts.test(new URL(v).hostname)),
    "Enter a valid https link",
  );

export const propertySchema = z
  .object({
    title: text.min(5, "Use at least 5 characters").max(150),
    slug: text
      .max(80)
      .regex(
        /^([a-z0-9]+(-[a-z0-9]+)*)?$/,
        "Use lowercase letters, numbers and hyphens",
      ),
    description: text.max(5000),
    category: z.enum(["residential", "commercial", "land"]),
    type: z.enum(ALL_TYPES),
    status: z.enum(STATUSES),
    pricingMode: z.enum(["exact", "range", "on_request"]),
    price: amount,
    minPrice: amount,
    maxPrice: amount,
    leasePeriod: z.enum(["", "week", "month", "year"]),
    bedrooms: count,
    bathrooms: count,
    parkingSpaces: count,
    landSize: amount,
    buildingSize: amount,
    address: text.max(200),
    city: text.max(100),
    province: z.enum(PROVINCES),
    latitude: decimal.pipe(z.number().min(-90).max(90).nullable()),
    longitude: decimal.pipe(z.number().min(-180).max(180).nullable()),
    mapsUrl: url(/(^|\.)(google\.com|goo\.gl)$/),
    youtubeUrl: url(/(^|\.)(youtube\.com|youtu\.be)$/),
    seoTitle: text.max(70, "Use at most 70 characters"),
    seoDescription: text.max(160, "Use at most 160 characters"),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (!(PROPERTY_TYPES[v.category] as readonly string[]).includes(v.type))
      issue("type", "Type does not match the category");
    if (v.pricingMode === "exact" && !v.price)
      issue("price", "Enter a price above zero");
    if (v.pricingMode === "range") {
      if (!v.minPrice) issue("minPrice", "Enter a minimum above zero");
      if (!v.maxPrice || (v.minPrice && v.maxPrice < v.minPrice))
        issue("maxPrice", "Must be at least the minimum");
    }
    if (
      v.status === "for_lease" &&
      v.pricingMode !== "on_request" &&
      !v.leasePeriod
    )
      issue("leasePeriod", "Choose a lease period");
    if ((v.latitude === null) !== (v.longitude === null))
      issue("longitude", "Enter both coordinates or neither");
  });

export type PropertyInput = z.input<typeof propertySchema>;
export type PropertyValues = z.output<typeof propertySchema>;

// Clears fields that do not apply and converts values for the database.
export function toRow(v: PropertyValues) {
  const money = (n: number | null) => (n === null ? null : n.toFixed(2));
  const noLease =
    v.pricingMode === "on_request" ||
    v.status === "for_sale" ||
    v.status === "sold";
  return {
    ...v,
    price: v.pricingMode === "exact" ? money(v.price) : null,
    minPrice: v.pricingMode === "range" ? money(v.minPrice) : null,
    maxPrice: v.pricingMode === "range" ? money(v.maxPrice) : null,
    leasePeriod: noLease ? null : v.leasePeriod || null,
    landSize: money(v.landSize),
    buildingSize: money(v.buildingSize),
    mapsUrl: v.mapsUrl || null,
    youtubeUrl: v.youtubeUrl || null,
    seoTitle: v.seoTitle || null,
    seoDescription: v.seoDescription || null,
  };
}

export const emptyProperty: PropertyInput = {
  title: "",
  slug: "",
  description: "",
  category: "residential",
  type: "house",
  status: "for_sale",
  pricingMode: "exact",
  price: "",
  minPrice: "",
  maxPrice: "",
  leasePeriod: "",
  bedrooms: "",
  bathrooms: "",
  parkingSpaces: "",
  landSize: "",
  buildingSize: "",
  address: "",
  city: "",
  province: "National Capital District (NCD)",
  latitude: "",
  longitude: "",
  mapsUrl: "",
  youtubeUrl: "",
  seoTitle: "",
  seoDescription: "",
};
