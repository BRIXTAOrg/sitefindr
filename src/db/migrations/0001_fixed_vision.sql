ALTER TABLE "sitefindr"."orders" ADD COLUMN "utm_source" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "utm_medium" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "utm_campaign" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "utm_content" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "utm_term" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "landing_path" text;--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD COLUMN "referrer_host" text;--> statement-breakpoint
CREATE INDEX "orders_created_idx" ON "sitefindr"."orders" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "orders_campaign_idx" ON "sitefindr"."orders" USING btree ("utm_campaign","created_at");--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_utm_source_len" CHECK (char_length("sitefindr"."orders"."utm_source") <= 100);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_utm_medium_len" CHECK (char_length("sitefindr"."orders"."utm_medium") <= 100);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_utm_campaign_len" CHECK (char_length("sitefindr"."orders"."utm_campaign") <= 100);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_utm_content_len" CHECK (char_length("sitefindr"."orders"."utm_content") <= 100);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_utm_term_len" CHECK (char_length("sitefindr"."orders"."utm_term") <= 100);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_landing_path_len" CHECK (char_length("sitefindr"."orders"."landing_path") <= 200);--> statement-breakpoint
ALTER TABLE "sitefindr"."orders" ADD CONSTRAINT "orders_referrer_host_len" CHECK (char_length("sitefindr"."orders"."referrer_host") <= 100);