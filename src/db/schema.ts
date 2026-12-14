// sitefindr schema (Drizzle + Postgres/PostGIS on self-hosted Supabase).
// No accounts, no OTP: guest checkout only.
// Requires: CREATE EXTENSION IF NOT EXISTS postgis;
import { sql } from "drizzle-orm";
import {
  pgSchema, integer, text, char, boolean, timestamp, jsonb,
  uniqueIndex, index, check, customType,
} from "drizzle-orm/pg-core";

export const sitefindrSchema = pgSchema("sitefindr");

// PostGIS columns. Write them with SQL helpers, e.g. sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`.
const point4326 = customType<{ data: string }>({ dataType: () => "geometry(Point,4326)" });
const polygon4326 = customType<{ data: string }>({ dataType: () => "geometry(Polygon,4326)" });
const ts = (name: string) => timestamp(name, { withTimezone: true });

// Enums (scoped to sitefindr)
export const stageEnum = sitefindrSchema.enum("site_stage", ["groundwork", "structure_rising", "structure_standing"]);
export const reviewEnum = sitefindrSchema.enum("site_review", ["pending", "approved", "rejected"]);
export const availabilityEnum = sitefindrSchema.enum("site_availability", ["available", "held", "locked", "retired", "not_a_site"]);
export const allocStatusEnum = sitefindrSchema.enum("allocation_status", ["held", "active", "expired", "released"]);
export const orderStatusEnum = sitefindrSchema.enum("order_status", ["created", "paid", "delivered", "cancelled", "refunded"]);
export const claimStatusEnum = sitefindrSchema.enum("claim_status", ["open", "topped_up", "refunded", "rejected"]);
export const lockExtensionStatusEnum = sitefindrSchema.enum("lock_extension_status", ["created", "paid", "failed"]);

/** One row per pin code we serve. The preview map starts at its centre. */
export const pincodes = sitefindrSchema.table("pincodes", {
  pincode: char("pincode", { length: 6 }).primaryKey(),
  areaName: text("area_name").notNull(),
  district: text("district"),
  state: text("state").notNull().default("Assam"),
  centre: point4326("centre").notNull(),
  isLive: boolean("is_live").notNull().default(false),
}, (t) => [
  check("pincode_digits", sql`${t.pincode} ~ '^[0-9]{6}$'`),
]);

/** Customers, known by email. No login. A row is created or updated at checkout. */
export const users = sitefindrSchema.table("users", {
  userId: integer("user_id").primaryKey().generatedAlwaysAsIdentity(),
  email: text("email").notNull(),
  whatsapp: text("whatsapp").notNull(), // E.164, e.g. +9176358.....
  phone: text("phone"),
  whatsappOptInAt: ts("whatsapp_opt_in_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("users_email_lower_uq").on(sql`lower(${t.email})`),
  check("users_whatsapp_e164", sql`${t.whatsapp} ~ '^\\+[0-9]{8,15}$'`),
]);

/** One row per purchase. Contact details are copied here, because delivery goes to what was typed at checkout. */
export const orders = sitefindrSchema.table("orders", {
  orderId: integer("order_id").primaryKey().generatedAlwaysAsIdentity(), // internal, never put in links
  orderRef: text("order_ref").notNull(),                                // random public number for emails/claims
  userId: integer("user_id").notNull().references(() => users.userId, { onDelete: "restrict" }),
  pincode: char("pincode", { length: 6 }).notNull().references(() => pincodes.pincode),
  plan: text("plan").notNull(),                                         // trial | basic | advanced | super | custom
  siteCount: integer("site_count").notNull(),
  lockDays: integer("lock_days").notNull(),                             // 15 or 30
  emailAtOrder: text("email_at_order").notNull(),
  whatsappAtOrder: text("whatsapp_at_order").notNull(),
  gstin: text("gstin"),
  billingState: text("billing_state"),
  baseAmountPaise: integer("base_amount_paise").notNull(),
  gstAmountPaise: integer("gst_amount_paise").notNull(),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  status: orderStatusEnum("status").notNull().default("created"),
  termsAcceptedAt: ts("terms_accepted_at"),
  paidAt: ts("paid_at"),
  deliveredAt: ts("delivered_at"),
  lockedUntil: ts("locked_until"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmContent: text("utm_content"),
  utmTerm: text("utm_term"),
  landingPath: text("landing_path"),
  referrerHost: text("referrer_host"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("orders_ref_uq").on(t.orderRef),
  uniqueIndex("orders_rzp_uq").on(t.razorpayOrderId),
  index("orders_user_idx").on(t.userId),
  index("orders_created_idx").on(t.createdAt),
  index("orders_campaign_idx").on(t.utmCampaign, t.createdAt),
  check("orders_utm_source_len", sql`char_length(${t.utmSource}) <= 100`),
  check("orders_utm_medium_len", sql`char_length(${t.utmMedium}) <= 100`),
  check("orders_utm_campaign_len", sql`char_length(${t.utmCampaign}) <= 100`),
  check("orders_utm_content_len", sql`char_length(${t.utmContent}) <= 100`),
  check("orders_utm_term_len", sql`char_length(${t.utmTerm}) <= 100`),
  check("orders_landing_path_len", sql`char_length(${t.landingPath}) <= 200`),
  check("orders_referrer_host_len", sql`char_length(${t.referrerHost}) <= 100`),
]);

/** Public label counters: one row per (MMYY in IST, last 3 digits of pincode). Incremented in the insert transaction. */
export const refCounters = sitefindrSchema.table("ref_counters", {
  period: char("period", { length: 4 }).notNull(),
  pin3: char("pin3", { length: 3 }).notNull(),
  lastSeq: integer("last_seq").notNull().default(0),
}, (t) => [
  uniqueIndex("ref_counters_uq").on(t.period, t.pin3),
]);

/**
 * Detected construction sites. Coordinates never leave the server before payment.
 *
 * SELLABLE RULE (no cron needed for correctness):
 *   review = 'approved' AND availability NOT IN ('retired','not_a_site')
 *   AND ( availability = 'available' OR reserved_until < now() )
 */
export const siteData = sitefindrSchema.table("site_data", {
  siteId: integer("site_id").primaryKey().generatedAlwaysAsIdentity(),
  refId: text("ref_id").notNull(), // internal label e.g. BX1226001AA, never shown to buyers
  pincode: char("pincode", { length: 6 }).notNull().references(() => pincodes.pincode),
  location: point4326("location").notNull(),
  footprint: polygon4326("footprint"),
  address: text("address"),
  areaName: text("area_name"),
  stage: stageEnum("stage").notNull(),
  fieldChecked: boolean("field_checked").notNull().default(false),
  review: reviewEnum("review").notNull().default("pending"),
  availability: availabilityEnum("availability").notNull().default("available"),
  reservedUntil: ts("reserved_until"),
  reservedOrderId: integer("reserved_order_id").references(() => orders.orderId, { onDelete: "set null" }),
  scanCategory: text("scan_category"),
  detectedAt: ts("detected_at").notNull(),
  lastSeenAt: ts("last_seen_at").notNull(),
  windowEndsAt: ts("window_ends_at"),
  retiredAt: ts("retired_at"),
  notSiteReason: text("not_site_reason"),
  notSiteAt: ts("not_site_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("site_ref_uq").on(t.refId),
  index("site_sellable_idx").on(t.pincode, t.review, t.availability),
  index("site_location_gix").using("gist", t.location),
]);

/** Who got which site, and when. History and "Site 1..N" numbering. */
export const orderSites = sitefindrSchema.table("order_sites", {
  orderSiteId: integer("order_site_id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.orderId, { onDelete: "cascade" }),
  siteId: integer("site_id").notNull().references(() => siteData.siteId, { onDelete: "restrict" }),
  siteNo: integer("site_no").notNull(), // "Site 1..N" shown to the buyer
  status: allocStatusEnum("status").notNull().default("held"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("order_site_once_uq").on(t.orderId, t.siteId),
  uniqueIndex("order_site_no_uq").on(t.orderId, t.siteNo),
  index("order_sites_site_idx").on(t.siteId),
]);

/** Shortfall claims reported within 3 days of delivery. */
export const claims = sitefindrSchema.table("claims", {
  claimId: integer("claim_id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.orderId, { onDelete: "restrict" }),
  missingSiteCount: integer("missing_site_count").notNull(),
  reportedVia: text("reported_via").notNull(), // 'whatsapp' | 'email' | 'both'
  notes: text("notes"),
  status: claimStatusEnum("status").notNull().default("open"),
  refundAmountPaise: integer("refund_amount_paise"),
  zohoCreditNoteId: text("zoho_credit_note_id"),
  resolvedAt: ts("resolved_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  index("claims_order_idx").on(t.orderId),
  check("claims_missing_positive", sql`${t.missingSiteCount} > 0`),
]);

/** One-time lock extensions for active orders. */
export const lockExtensions = sitefindrSchema.table("lock_extensions", {
  extensionId: integer("extension_id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.orderId, { onDelete: "restrict" }),
  addedDays: integer("added_days").notNull(),
  previousLockedUntil: ts("previous_locked_until").notNull(),
  newLockedUntil: ts("new_locked_until").notNull(),
  baseAmountPaise: integer("base_amount_paise").notNull(),
  gstAmountPaise: integer("gst_amount_paise").notNull(),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  status: lockExtensionStatusEnum("status").notNull().default("created"),
  paidAt: ts("paid_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("lock_ext_rzp_uq").on(t.razorpayOrderId),
  index("lock_ext_order_idx").on(t.orderId),
]);

/** Waitlist for uncovered or low-coverage pin codes. */
export const notifyRequests = sitefindrSchema.table("notify_requests", {
  requestId: integer("request_id").primaryKey().generatedAlwaysAsIdentity(),
  pincode: char("pincode", { length: 6 }).notNull(),
  whatsapp: text("whatsapp").notNull(),
  email: text("email"),
  notifiedAt: ts("notified_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("notify_pin_wa_uq").on(t.pincode, t.whatsapp),
  check("notify_pincode_digits", sql`${t.pincode} ~ '^[0-9]{6}$'`),
  check("notify_whatsapp_e164", sql`${t.whatsapp} ~ '^\\+[0-9]{8,15}$'`),
]);

/** Idempotency and audit log for Razorpay & Zoho webhooks. */
export const webhookEvents = sitefindrSchema.table("webhook_events", {
  eventId: integer("event_id").primaryKey().generatedAlwaysAsIdentity(),
  provider: text("provider").notNull(), // 'razorpay' | 'zoho'
  providerEventId: text("provider_event_id").notNull(),
  eventType: text("event_type").notNull(),
  orderId: integer("order_id").references(() => orders.orderId, { onDelete: "set null" }),
  payload: jsonb("payload").notNull(),
  processedAt: ts("processed_at"),
  error: text("error"),
  receivedAt: ts("received_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("webhook_provider_event_uq").on(t.provider, t.providerEventId),
  index("webhook_order_idx").on(t.orderId),
]);