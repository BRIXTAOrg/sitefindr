CREATE SCHEMA "sitemind";
--> statement-breakpoint
CREATE TYPE "sitemind"."allocation_status" AS ENUM('held', 'active', 'expired', 'released');--> statement-breakpoint
CREATE TYPE "sitemind"."site_availability" AS ENUM('available', 'held', 'locked', 'retired', 'not_a_site');--> statement-breakpoint
CREATE TYPE "sitemind"."claim_status" AS ENUM('open', 'topped_up', 'refunded', 'rejected');--> statement-breakpoint
CREATE TYPE "sitemind"."lock_extension_status" AS ENUM('created', 'paid', 'failed');--> statement-breakpoint
CREATE TYPE "sitemind"."order_status" AS ENUM('created', 'paid', 'delivered', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TYPE "sitemind"."site_review" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "sitemind"."site_stage" AS ENUM('groundwork', 'structure_rising', 'structure_standing');--> statement-breakpoint
CREATE TABLE "sitemind"."claims" (
	"claim_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."claims_claim_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"order_id" integer NOT NULL,
	"missing_site_count" integer NOT NULL,
	"reported_via" text NOT NULL,
	"notes" text,
	"status" "sitemind"."claim_status" DEFAULT 'open' NOT NULL,
	"refund_amount_paise" integer,
	"zoho_credit_note_id" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "claims_missing_positive" CHECK ("sitemind"."claims"."missing_site_count" > 0)
);
--> statement-breakpoint
CREATE TABLE "sitemind"."lock_extensions" (
	"extension_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."lock_extensions_extension_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"order_id" integer NOT NULL,
	"added_days" integer NOT NULL,
	"previous_locked_until" timestamp with time zone NOT NULL,
	"new_locked_until" timestamp with time zone NOT NULL,
	"base_amount_paise" integer NOT NULL,
	"gst_amount_paise" integer NOT NULL,
	"razorpay_order_id" text,
	"razorpay_payment_id" text,
	"status" "sitemind"."lock_extension_status" DEFAULT 'created' NOT NULL,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitemind"."notify_requests" (
	"request_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."notify_requests_request_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"pincode" char(6) NOT NULL,
	"whatsapp" text NOT NULL,
	"email" text,
	"notified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notify_pincode_digits" CHECK ("sitemind"."notify_requests"."pincode" ~ '^[0-9]{6}$'),
	CONSTRAINT "notify_whatsapp_e164" CHECK ("sitemind"."notify_requests"."whatsapp" ~ '^\+[0-9]{8,15}$')
);
--> statement-breakpoint
CREATE TABLE "sitemind"."order_sites" (
	"order_site_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."order_sites_order_site_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"order_id" integer NOT NULL,
	"site_id" integer NOT NULL,
	"site_no" integer NOT NULL,
	"status" "sitemind"."allocation_status" DEFAULT 'held' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitemind"."orders" (
	"order_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."orders_order_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"order_ref" text NOT NULL,
	"user_id" integer NOT NULL,
	"pincode" char(6) NOT NULL,
	"plan" text NOT NULL,
	"site_count" integer NOT NULL,
	"lock_days" integer NOT NULL,
	"email_at_order" text NOT NULL,
	"whatsapp_at_order" text NOT NULL,
	"gstin" text,
	"billing_state" text,
	"base_amount_paise" integer NOT NULL,
	"gst_amount_paise" integer NOT NULL,
	"razorpay_order_id" text,
	"razorpay_payment_id" text,
	"status" "sitemind"."order_status" DEFAULT 'created' NOT NULL,
	"terms_accepted_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"locked_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitemind"."pincodes" (
	"pincode" char(6) PRIMARY KEY NOT NULL,
	"area_name" text NOT NULL,
	"district" text,
	"state" text DEFAULT 'Assam' NOT NULL,
	"centre" geometry(Point,4326) NOT NULL,
	"is_live" boolean DEFAULT false NOT NULL,
	CONSTRAINT "pincode_digits" CHECK ("sitemind"."pincodes"."pincode" ~ '^[0-9]{6}$')
);
--> statement-breakpoint
CREATE TABLE "sitemind"."ref_counters" (
	"period" char(4) NOT NULL,
	"pin3" char(3) NOT NULL,
	"last_seq" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitemind"."site_data" (
	"site_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."site_data_site_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"ref_id" text NOT NULL,
	"pincode" char(6) NOT NULL,
	"location" geometry(Point,4326) NOT NULL,
	"footprint" geometry(Polygon,4326),
	"address" text,
	"area_name" text,
	"stage" "sitemind"."site_stage" NOT NULL,
	"field_checked" boolean DEFAULT false NOT NULL,
	"review" "sitemind"."site_review" DEFAULT 'pending' NOT NULL,
	"availability" "sitemind"."site_availability" DEFAULT 'available' NOT NULL,
	"reserved_until" timestamp with time zone,
	"reserved_order_id" integer,
	"scan_category" text,
	"detected_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone NOT NULL,
	"window_ends_at" timestamp with time zone,
	"retired_at" timestamp with time zone,
	"not_site_reason" text,
	"not_site_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sitemind"."users" (
	"user_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."users_user_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"email" text NOT NULL,
	"whatsapp" text NOT NULL,
	"phone" text,
	"whatsapp_opt_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_whatsapp_e164" CHECK ("sitemind"."users"."whatsapp" ~ '^\+[0-9]{8,15}$')
);
--> statement-breakpoint
CREATE TABLE "sitemind"."webhook_events" (
	"event_id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sitemind"."webhook_events_event_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"provider" text NOT NULL,
	"provider_event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"order_id" integer,
	"payload" jsonb NOT NULL,
	"processed_at" timestamp with time zone,
	"error" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sitemind"."claims" ADD CONSTRAINT "claims_order_id_orders_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "sitemind"."orders"("order_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."lock_extensions" ADD CONSTRAINT "lock_extensions_order_id_orders_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "sitemind"."orders"("order_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."order_sites" ADD CONSTRAINT "order_sites_order_id_orders_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "sitemind"."orders"("order_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."order_sites" ADD CONSTRAINT "order_sites_site_id_site_data_site_id_fk" FOREIGN KEY ("site_id") REFERENCES "sitemind"."site_data"("site_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."orders" ADD CONSTRAINT "orders_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "sitemind"."users"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."orders" ADD CONSTRAINT "orders_pincode_pincodes_pincode_fk" FOREIGN KEY ("pincode") REFERENCES "sitemind"."pincodes"("pincode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."site_data" ADD CONSTRAINT "site_data_pincode_pincodes_pincode_fk" FOREIGN KEY ("pincode") REFERENCES "sitemind"."pincodes"("pincode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."site_data" ADD CONSTRAINT "site_data_reserved_order_id_orders_order_id_fk" FOREIGN KEY ("reserved_order_id") REFERENCES "sitemind"."orders"("order_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sitemind"."webhook_events" ADD CONSTRAINT "webhook_events_order_id_orders_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "sitemind"."orders"("order_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "claims_order_idx" ON "sitemind"."claims" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lock_ext_rzp_uq" ON "sitemind"."lock_extensions" USING btree ("razorpay_order_id");--> statement-breakpoint
CREATE INDEX "lock_ext_order_idx" ON "sitemind"."lock_extensions" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notify_pin_wa_uq" ON "sitemind"."notify_requests" USING btree ("pincode","whatsapp");--> statement-breakpoint
CREATE UNIQUE INDEX "order_site_once_uq" ON "sitemind"."order_sites" USING btree ("order_id","site_id");--> statement-breakpoint
CREATE UNIQUE INDEX "order_site_no_uq" ON "sitemind"."order_sites" USING btree ("order_id","site_no");--> statement-breakpoint
CREATE INDEX "order_sites_site_idx" ON "sitemind"."order_sites" USING btree ("site_id");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_ref_uq" ON "sitemind"."orders" USING btree ("order_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_rzp_uq" ON "sitemind"."orders" USING btree ("razorpay_order_id");--> statement-breakpoint
CREATE INDEX "orders_user_idx" ON "sitemind"."orders" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_counters_uq" ON "sitemind"."ref_counters" USING btree ("period","pin3");--> statement-breakpoint
CREATE UNIQUE INDEX "site_ref_uq" ON "sitemind"."site_data" USING btree ("ref_id");--> statement-breakpoint
CREATE INDEX "site_sellable_idx" ON "sitemind"."site_data" USING btree ("pincode","review","availability");--> statement-breakpoint
CREATE INDEX "site_location_gix" ON "sitemind"."site_data" USING gist ("location");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_uq" ON "sitemind"."users" USING btree (lower("email"));--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_provider_event_uq" ON "sitemind"."webhook_events" USING btree ("provider","provider_event_id");--> statement-breakpoint
CREATE INDEX "webhook_order_idx" ON "sitemind"."webhook_events" USING btree ("order_id");