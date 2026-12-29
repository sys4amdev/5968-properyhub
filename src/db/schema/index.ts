import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { PROPERTY_TYPES, PROVINCES } from "@/lib/constants/property";

export const category = pgEnum("category", [
  "residential",
  "commercial",
  "land",
]);
export const propertyType = pgEnum("property_type", [
  "house",
  "villa",
  "apartment",
  "rooms",
  "lodge",
  "guest_house",
  "hotel",
  "restaurant",
  "land",
]);
export const propertyStatus = pgEnum("property_status", [
  "for_sale",
  "for_lease",
  "sold",
  "leased",
  "under_maintenance",
]);
export const pricingMode = pgEnum("pricing_mode", [
  "exact",
  "range",
  "on_request",
]);
export const leasePeriod = pgEnum("lease_period", ["week", "month", "year"]);
export const commentStatus = pgEnum("comment_status", ["pending", "approved"]);
export const subscriptionStatus = pgEnum("subscription_status", [
  "pending",
  "active",
  "unsubscribed",
]);
export const enquiryStatus = pgEnum("enquiry_status", [
  "new",
  "read",
  "responded",
  "closed",
]);
export const emailStatus = pgEnum("email_status", [
  "reserved",
  "accepted",
  "delivered",
  "failed",
  "released",
]);
export const jobStatus = pgEnum("job_status", [
  "queued",
  "sending",
  "sent",
  "failed",
  "unknown",
  "cancelled",
]);

const id = () => uuid().primaryKey().defaultRandom();
const time = () => timestamp({ withTimezone: true });
const createdAt = () => time().notNull().defaultNow();
const updatedAt = () => createdAt().$onUpdate(() => new Date());
const money = () => numeric({ precision: 14, scale: 2 });
// Only for trusted constants, never user input.
const list = (values: readonly string[]) =>
  sql.raw(values.map((v) => `'${v.replaceAll("'", "''")}'`).join(","));

export const users = pgTable(
  "users",
  {
    id: id(),
    clerkUserId: text().notNull().unique(),
    username: text().notNull().unique(),
    role: text().notNull().default("admin"),
    deactivatedAt: time(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("users_role", sql`${t.role} = 'admin'`)],
).enableRLS();

export const properties = pgTable(
  "properties",
  {
    id: id(),
    title: text().notNull(),
    slug: text().notNull().unique(),
    description: text().notNull().default(""),
    category: category().notNull(),
    type: propertyType().notNull(),
    status: propertyStatus().notNull(),
    featured: boolean().notNull().default(false),
    pricingMode: pricingMode().notNull(),
    price: money(),
    minPrice: money(),
    maxPrice: money(),
    leasePeriod: leasePeriod(),
    bedrooms: integer(),
    bathrooms: integer(),
    parkingSpaces: integer(),
    landSize: money(),
    buildingSize: money(),
    address: text().notNull().default(""),
    city: text().notNull().default(""),
    province: text().notNull(),
    country: text().notNull().default("Papua New Guinea"),
    latitude: doublePrecision(),
    longitude: doublePrecision(),
    mapsUrl: text(),
    youtubeUrl: text(),
    seoTitle: text(),
    seoDescription: text(),
    isPublished: boolean().notNull().default(false),
    publishedAt: time(),
    archivedAt: time(),
    viewCount: integer().notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "properties_category_type",
      sql.join(
        Object.entries(PROPERTY_TYPES).map(
          ([c, types]) =>
            sql`(${t.category} = ${sql.raw(`'${c}'`)} and ${t.type} in (${list(types)}))`,
        ),
        sql` or `,
      ),
    ),
    check("properties_province", sql`${t.province} in (${list(PROVINCES)})`),
    check(
      "properties_pricing",
      sql`
    (${t.pricingMode} = 'exact' and ${t.price} is not null and ${t.price} > 0 and ${t.minPrice} is null and ${t.maxPrice} is null) or
    (${t.pricingMode} = 'range' and ${t.price} is null and ${t.minPrice} is not null and ${t.maxPrice} is not null and ${t.minPrice} > 0 and ${t.maxPrice} >= ${t.minPrice}) or
    (${t.pricingMode} = 'on_request' and ${t.price} is null and ${t.minPrice} is null and ${t.maxPrice} is null)`,
    ),
    check(
      "properties_lease_period",
      sql`
    case when ${t.pricingMode} = 'on_request' or ${t.status} in ('for_sale', 'sold') then ${t.leasePeriod} is null
         when ${t.status} = 'for_lease' then ${t.leasePeriod} is not null
         else true end`,
    ),
    check(
      "properties_coordinates",
      sql`(${t.latitude} is null) = (${t.longitude} is null) and ${t.latitude} between -90 and 90 and ${t.longitude} between -180 and 180`,
    ),
    check(
      "properties_non_negative",
      sql`${t.bedrooms} >= 0 and ${t.bathrooms} >= 0 and ${t.parkingSpaces} >= 0 and ${t.landSize} >= 0 and ${t.buildingSize} >= 0 and ${t.viewCount} >= 0`,
    ),
    check(
      "properties_published",
      sql`not ${t.isPublished} or ${t.publishedAt} is not null`,
    ),
    check(
      "properties_featured",
      sql`not ${t.featured} or (${t.isPublished} and ${t.archivedAt} is null)`,
    ),
    index("properties_public_idx")
      .on(t.publishedAt, t.id)
      .where(sql`${t.isPublished} and ${t.archivedAt} is null`),
    index("properties_filter_idx").on(t.status, t.category, t.type, t.province),
    index("properties_featured_idx")
      .on(t.featured)
      .where(sql`${t.featured}`),
    index("properties_search_idx").using(
      "gin",
      t.title.op("gin_trgm_ops"),
      t.description.op("gin_trgm_ops"),
      t.address.op("gin_trgm_ops"),
      t.city.op("gin_trgm_ops"),
    ),
  ],
).enableRLS();

const propertyRef = () =>
  uuid().references(() => properties.id, { onDelete: "cascade" });
const fileColumns = () => ({
  id: id(),
  propertyId: propertyRef().notNull(),
  storageKey: text().notNull().unique(),
  url: text().notNull(),
  originalName: text().notNull(),
  mimeType: text().notNull(),
  sizeBytes: integer().notNull(),
  createdAt: createdAt(),
});

export const propertyImages = pgTable(
  "property_images",
  {
    ...fileColumns(),
    altText: text().notNull().default(""),
    position: integer().notNull(),
    isPrimary: boolean().notNull().default(false),
  },
  (t) => [
    check("images_size", sql`${t.sizeBytes} between 1 and 5242880`),
    check("images_position", sql`${t.position} between 0 and 5`),
    uniqueIndex("images_one_primary")
      .on(t.propertyId)
      .where(sql`${t.isPrimary}`),
    index("images_property_idx").on(t.propertyId, t.position),
  ],
).enableRLS();

export const propertyDocuments = pgTable(
  "property_documents",
  fileColumns(),
  (t) => [
    check("documents_size", sql`${t.sizeBytes} between 1 and 10485760`),
    index("documents_property_idx").on(t.propertyId),
  ],
).enableRLS();

export const comments = pgTable(
  "comments",
  {
    id: id(),
    propertyId: propertyRef().notNull(),
    name: text().notNull(),
    email: text().notNull(),
    body: text().notNull(),
    status: commentStatus().notNull().default("pending"),
    createdAt: createdAt(),
  },
  (t) => [
    index("comments_property_idx").on(t.propertyId, t.status),
    index("comments_status_idx").on(t.status, t.createdAt),
  ],
).enableRLS();

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull().unique(),
    status: subscriptionStatus().notNull().default("pending"),
    confirmTokenHash: text().unique(),
    confirmExpiresAt: time(),
    confirmedAt: time(),
    unsubscribedAt: time(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("subscriptions_email", sql`${t.email} = lower(trim(${t.email}))`),
  ],
).enableRLS();

export const enquiries = pgTable(
  "enquiries",
  {
    id: id(),
    submissionId: uuid().notNull().unique(),
    propertyId: uuid().references(() => properties.id, {
      onDelete: "set null",
    }),
    name: text().notNull(),
    email: text().notNull(),
    phone: text().notNull(),
    message: text().notNull(),
    status: enquiryStatus().notNull().default("new"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("enquiries_status_idx").on(t.status, t.createdAt)],
).enableRLS();

export const settings = pgTable(
  "settings",
  {
    id: id(),
    singleton: boolean().notNull().default(true).unique(),
    companyName: text(),
    email: text(),
    phone: text(),
    whatsapp: text(),
    address: text(),
    businessHours: text(),
    mapsUrl: text(),
    agentName: text(),
    agentEmail: text(),
    agentPhone: text(),
    homepageIntro: text(),
    aboutProfile: text(),
    mission: text(),
    vision: text(),
    companyValues: text(),
    experience: text(),
    whyChooseUs: text(),
    socialLinks: jsonb().$type<Record<string, string>>().notNull().default({}),
    seoTitle: text(),
    seoDescription: text(),
    ogImageKey: text(),
    notifyNewListings: boolean().notNull().default(false),
    updatedAt: updatedAt(),
  },
  (t) => [check("settings_singleton", sql`${t.singleton}`)],
).enableRLS();

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: id(),
    userId: uuid().references(() => users.id, { onDelete: "restrict" }),
    action: text().notNull(),
    entityType: text().notNull(),
    entityId: uuid(),
    details: jsonb().$type<Record<string, unknown>>(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)],
).enableRLS();

export const emailLogs = pgTable(
  "email_logs",
  {
    id: id(),
    recipient: text().notNull(),
    type: text().notNull(),
    propertyId: uuid().references(() => properties.id, {
      onDelete: "set null",
    }),
    status: emailStatus().notNull().default("reserved"),
    providerRef: text(),
    error: text(),
    sentAt: time(),
    createdAt: createdAt(),
  },
  (t) => [
    index("email_logs_budget_idx")
      .on(t.createdAt)
      .where(sql`${t.status} <> 'released'`),
  ],
).enableRLS();

export const propertyViews = pgTable(
  "property_views",
  {
    id: id(),
    propertyId: propertyRef().notNull(),
    visitorHash: text().notNull(),
    viewedAt: createdAt(),
  },
  (t) => [
    index("views_lookup_idx").on(t.propertyId, t.visitorHash, t.viewedAt),
    index("views_age_idx").on(t.viewedAt),
  ],
).enableRLS();

export const notificationJobs = pgTable(
  "notification_jobs",
  {
    id: id(),
    propertyId: propertyRef().notNull(),
    subscriptionId: uuid()
      .notNull()
      .references(() => subscriptions.id, { onDelete: "cascade" }),
    status: jobStatus().notNull().default("queued"),
    attempts: integer().notNull().default(0),
    lastError: text(),
    firstAttemptAt: time(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("jobs_property_subscription").on(t.propertyId, t.subscriptionId),
    index("jobs_status_idx").on(t.status, t.createdAt),
  ],
).enableRLS();

export const rateLimits = pgTable(
  "rate_limits",
  {
    id: id(),
    key: text().notNull().unique(),
    count: integer().notNull().default(1),
    windowStart: createdAt(),
  },
  (t) => [index("rate_limits_window_idx").on(t.windowStart)],
).enableRLS();
