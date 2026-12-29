DROP INDEX "email_logs_created_idx";--> statement-breakpoint
CREATE INDEX "email_logs_budget_idx" ON "email_logs" USING btree ("created_at") WHERE "email_logs"."status" <> 'released';