CREATE TYPE "public"."category" AS ENUM('residential', 'commercial', 'land');--> statement-breakpoint
CREATE TYPE "public"."comment_status" AS ENUM('pending', 'approved');--> statement-breakpoint
CREATE TYPE "public"."email_status" AS ENUM('reserved', 'accepted', 'delivered', 'failed', 'released');--> statement-breakpoint
CREATE TYPE "public"."enquiry_status" AS ENUM('new', 'read', 'responded', 'closed');--> statement-breakpoint
CREATE TYPE "public"."job_status" AS ENUM('queued', 'sending', 'sent', 'failed', 'unknown', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."lease_period" AS ENUM('week', 'month', 'year');--> statement-breakpoint
CREATE TYPE "public"."pricing_mode" AS ENUM('exact', 'range', 'on_request');--> statement-breakpoint
CREATE TYPE "public"."property_status" AS ENUM('for_sale', 'for_lease', 'sold', 'leased', 'under_maintenance');--> statement-breakpoint
CREATE TYPE "public"."property_type" AS ENUM('house', 'villa', 'apartment', 'rooms', 'lodge', 'guest_house', 'hotel', 'restaurant', 'land');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('pending', 'active', 'unsubscribed');--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"body" text NOT NULL,
	"status" "comment_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "email_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient" text NOT NULL,
	"type" text NOT NULL,
	"property_id" uuid,
	"status" "email_status" DEFAULT 'reserved' NOT NULL,
	"provider_ref" text,
	"error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"property_id" uuid,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"message" text NOT NULL,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiries_submissionId_unique" UNIQUE("submission_id")
);
--> statement-breakpoint
ALTER TABLE "enquiries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notification_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"subscription_id" uuid NOT NULL,
	"status" "job_status" DEFAULT 'queued' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text,
	"first_attempt_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_property_subscription" UNIQUE("property_id","subscription_id")
);
--> statement-breakpoint
ALTER TABLE "notification_jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"category" "category" NOT NULL,
	"type" "property_type" NOT NULL,
	"status" "property_status" NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"pricing_mode" "pricing_mode" NOT NULL,
	"price" numeric(14, 2),
	"min_price" numeric(14, 2),
	"max_price" numeric(14, 2),
	"lease_period" "lease_period",
	"bedrooms" integer,
	"bathrooms" integer,
	"parking_spaces" integer,
	"land_size" numeric(14, 2),
	"building_size" numeric(14, 2),
	"address" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"province" text NOT NULL,
	"country" text DEFAULT 'Papua New Guinea' NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"maps_url" text,
	"youtube_url" text,
	"seo_title" text,
	"seo_description" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"view_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "properties_slug_unique" UNIQUE("slug"),
	CONSTRAINT "properties_category_type" CHECK (("properties"."category" = 'residential' and "properties"."type" in ('house','villa','apartment','rooms')) or ("properties"."category" = 'commercial' and "properties"."type" in ('apartment','lodge','guest_house','hotel','restaurant','rooms')) or ("properties"."category" = 'land' and "properties"."type" in ('land'))),
	CONSTRAINT "properties_province" CHECK ("properties"."province" in ('Central','Chimbu (Simbu)','East New Britain','East Sepik','Eastern Highlands','Enga','Gulf','Hela','Jiwaka','Madang','Manus','Milne Bay','Morobe','National Capital District (NCD)','New Ireland','Northern (Oro)','Southern Highlands','West New Britain','West Sepik (Sandaun)','Western (Fly)','Western Highlands','AROB')),
	CONSTRAINT "properties_pricing" CHECK (
    ("properties"."pricing_mode" = 'exact' and "properties"."price" is not null and "properties"."price" > 0 and "properties"."min_price" is null and "properties"."max_price" is null) or
    ("properties"."pricing_mode" = 'range' and "properties"."price" is null and "properties"."min_price" is not null and "properties"."max_price" is not null and "properties"."min_price" > 0 and "properties"."max_price" >= "properties"."min_price") or
    ("properties"."pricing_mode" = 'on_request' and "properties"."price" is null and "properties"."min_price" is null and "properties"."max_price" is null)),
	CONSTRAINT "properties_lease_period" CHECK (
    case when "properties"."pricing_mode" = 'on_request' or "properties"."status" in ('for_sale', 'sold') then "properties"."lease_period" is null
         when "properties"."status" = 'for_lease' then "properties"."lease_period" is not null
         else true end),
	CONSTRAINT "properties_coordinates" CHECK (("properties"."latitude" is null) = ("properties"."longitude" is null) and "properties"."latitude" between -90 and 90 and "properties"."longitude" between -180 and 180),
	CONSTRAINT "properties_non_negative" CHECK ("properties"."bedrooms" >= 0 and "properties"."bathrooms" >= 0 and "properties"."parking_spaces" >= 0 and "properties"."land_size" >= 0 and "properties"."building_size" >= 0 and "properties"."view_count" >= 0),
	CONSTRAINT "properties_published" CHECK (not "properties"."is_published" or "properties"."published_at" is not null),
	CONSTRAINT "properties_featured" CHECK (not "properties"."featured" or ("properties"."is_published" and "properties"."archived_at" is null))
);
--> statement-breakpoint
ALTER TABLE "properties" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "property_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"url" text NOT NULL,
	"original_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "property_documents_storageKey_unique" UNIQUE("storage_key"),
	CONSTRAINT "documents_size" CHECK ("property_documents"."size_bytes" between 1 and 10485760)
);
--> statement-breakpoint
ALTER TABLE "property_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "property_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"url" text NOT NULL,
	"original_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"position" integer NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	CONSTRAINT "property_images_storageKey_unique" UNIQUE("storage_key"),
	CONSTRAINT "images_size" CHECK ("property_images"."size_bytes" between 1 and 5242880),
	CONSTRAINT "images_position" CHECK ("property_images"."position" between 0 and 5)
);
--> statement-breakpoint
ALTER TABLE "property_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "property_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"property_id" uuid NOT NULL,
	"visitor_hash" text NOT NULL,
	"viewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "property_views" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rate_limits_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"singleton" boolean DEFAULT true NOT NULL,
	"company_name" text,
	"email" text,
	"phone" text,
	"whatsapp" text,
	"address" text,
	"business_hours" text,
	"maps_url" text,
	"agent_name" text,
	"agent_email" text,
	"agent_phone" text,
	"homepage_intro" text,
	"about_profile" text,
	"mission" text,
	"vision" text,
	"company_values" text,
	"experience" text,
	"why_choose_us" text,
	"social_links" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"og_image_key" text,
	"notify_new_listings" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_singleton_unique" UNIQUE("singleton"),
	CONSTRAINT "settings_singleton" CHECK ("settings"."singleton")
);
--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"status" "subscription_status" DEFAULT 'pending' NOT NULL,
	"confirm_token_hash" text,
	"confirm_expires_at" timestamp with time zone,
	"confirmed_at" timestamp with time zone,
	"unsubscribed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "subscriptions_email_unique" UNIQUE("email"),
	CONSTRAINT "subscriptions_confirmTokenHash_unique" UNIQUE("confirm_token_hash"),
	CONSTRAINT "subscriptions_email" CHECK ("subscriptions"."email" = lower(trim("subscriptions"."email")))
);
--> statement-breakpoint
ALTER TABLE "subscriptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_user_id" text NOT NULL,
	"username" text NOT NULL,
	"role" text DEFAULT 'admin' NOT NULL,
	"deactivated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerkUserId_unique" UNIQUE("clerk_user_id"),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_role" CHECK ("users"."role" = 'admin')
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_documents" ADD CONSTRAINT "property_documents_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_images" ADD CONSTRAINT "property_images_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_views" ADD CONSTRAINT "property_views_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_created_idx" ON "activity_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "comments_property_idx" ON "comments" USING btree ("property_id","status");--> statement-breakpoint
CREATE INDEX "comments_status_idx" ON "comments" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "email_logs_created_idx" ON "email_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "enquiries_status_idx" ON "enquiries" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "jobs_status_idx" ON "notification_jobs" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "properties_public_idx" ON "properties" USING btree ("published_at","id") WHERE "properties"."is_published" and "properties"."archived_at" is null;--> statement-breakpoint
CREATE INDEX "properties_filter_idx" ON "properties" USING btree ("status","category","type","province");--> statement-breakpoint
CREATE INDEX "properties_featured_idx" ON "properties" USING btree ("featured") WHERE "properties"."featured";--> statement-breakpoint
CREATE INDEX "properties_search_idx" ON "properties" USING gin ("title" gin_trgm_ops,"description" gin_trgm_ops,"address" gin_trgm_ops,"city" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "documents_property_idx" ON "property_documents" USING btree ("property_id");--> statement-breakpoint
CREATE UNIQUE INDEX "images_one_primary" ON "property_images" USING btree ("property_id") WHERE "property_images"."is_primary";--> statement-breakpoint
CREATE INDEX "images_property_idx" ON "property_images" USING btree ("property_id","position");--> statement-breakpoint
CREATE INDEX "views_lookup_idx" ON "property_views" USING btree ("property_id","visitor_hash","viewed_at");--> statement-breakpoint
CREATE INDEX "views_age_idx" ON "property_views" USING btree ("viewed_at");--> statement-breakpoint
CREATE INDEX "rate_limits_window_idx" ON "rate_limits" USING btree ("window_start");