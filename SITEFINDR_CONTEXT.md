# SiteFindr: Project Context

Last updated: 2026-12-09. Keep this file current. Paste it at the start of any new working session.

Items marked **[CONFIRM]** are assumptions that the owner has not explicitly approved.

---

## 1. What this is

**SiteFindr** (pronounced "Site Finder") is a self-serve product made by **Brixta** under the legal authority of **Brixta Corporation** (Guwahati, Assam — the registered legal entity behind **SiteFindr**). It sells **active construction site leads**: where a site is and roughly what stage it has reached. Sites are detected from satellite data and are **not individually field-verified**.

- **Branding rule:** Public UI (header, hero, checkout, Razorpay popup) displays strictly **SiteFindr** — never "by Brixta" or "by Dulfer". Only legal pages (`/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`, `/contact`) and `/about` state that SiteFindr is a product made by Brixta under the legal authority of Brixta Corporation.
- **Buyers:** dealers, contractors, and sales reps in cement, TMT, bricks, paint, PVC, electricals, tiles, interiors, and furnishing.
- **Mobile-first.** Most buyers will be on phones.
- **Small team.** Delivery is **manual** for now. Automate later.

## 2. Product and pricing (current model)

All prices are **base price + 18% GST**. GST is charged separately on the plan and on the lock add-on. Brixta Corporation is GST-registered.

| Plan | Price (+GST) | Max Sites | Radius | Lock |
|---|---|---|---|---|
| Basic | ₹999 | Maximum of 10 active sites | 1 km | 15 days |
| Advanced | ₹1,699 | Maximum of 20 active sites | 1 km | 15 days |
| Super | ₹2,399 | Maximum of 35 active sites | 3 km | 15 days **[CONFIRM]** |
| Custom | contact us | any | any | any |

- **Maximum site counts:** Plan site numbers (10, 20, 35) are the **maximum** active sites delivered per order. Actual site counts can be lower because some areas genuinely have fewer active constructions than others.
- **Lock add-on:** +₹299 (+GST) for a 30-day lock instead of 15, optional.
- **Lock:** sites are exclusive to that buyer and are not given to anyone else during the lock period.
- **Lock extension:** covers the **whole order**, only possible **while the lock is still active**. One-time payment, no recurring billing or auto-debit.
- **Reminder:** an email 3 days before the lock ends, with an "Extend for ₹299" link (daily job via Resend).
- **Delivery:** within **24 hours** of payment, by hand. A Google Sheet (order-scoped site number, location, coordinates, stage) and a Google My Maps link, sent by WhatsApp, email, or both.

### Shortages and refunds

- **Low local site count is non-refundable:** Because each plan provides up to a maximum number of sites, if a chosen area or radius simply has fewer active construction sites than the plan maximum, no partial or full refund applies.
- **Undelivered / short-delivered available sites:** If we fail to deliver within 24 hours of confirmed payment (and cannot deliver after contact), the buyer gets a full refund. If active sites were available at order time and we delivered fewer due to our error, the buyer can choose additional sites in the same area (if available) or a manual refund of the per-site price plus GST.
- **Claims:** buyer messages us on **WhatsApp and email** with the **order ID (`SF-...`) and transaction ID** within **3 days of delivery**. A "Report an issue" link goes in the delivery email.
- **No refund for wrong sites:** If a delivered site turns out to be wasteland, a dump yard, a shed, or a finished building, that is not refundable. Detection accuracy is about 70% and is stated plainly on the site and in the terms.

## 3. User flow

**Guest checkout is the default.** No accounts, no OTP, no Supabase Auth.

1. **Landing (`/`):** Visitor enters a 6-digit pin code.
2. **Preview page (`/sites?pin=XXXXXX`):** Interactive label-free MapLibre map with radius circle + locked site cards.
3. **Checkout page (`/checkout`):** Plan selector (Basic preselected), 30-day lock toggle, email, WhatsApp number, required policy consent checkbox, optional WhatsApp marketing opt-in, optional GSTIN and billing state. Server creates the order, holds sites for 15 minutes, and opens Razorpay Checkout.
4. **Pay with Razorpay:** Browser callback redirects to `/order/SF-...`; Razorpay webhook marks the order `paid` and locks the sites.
5. **Confirmation email & GST invoice** (Resend + Zoho Invoice — Milestone 4).
6. **Manual delivery** within 24 hours via `/admin` CSV/KML export (Milestone 5).

## 4. Preview page rules

- **Map:** MapLibre (`maplibre-gl` v5) using OpenFreeMap dark tiles with all `symbol` layers stripped (street-layout-only, label-free, no landmarks, no site markers) and `styleimagemissing` handled with a 1×1 transparent pixel. OpenStreetMap credit kept visible.
- **Pan & grid snap:** Fixed centre crosshair with a geodesic radius circle (1 km or 3 km toggle). Panning is clamped to 2.5 km from pin code centre and snapped to a ~500 m grid (`0.0045` deg) before querying `/api/preview`.
- **Rate-limit:** `/api/preview` is rate-limited by IP (30 req/min).
- **Zero pre-payment leaks:** `sitefindr.get_preview_sites` returns only `siteNo` (`1..N`), coarse estimated `stage`, `windowColor`, `windowLabel`, `fieldChecked`, `detectedDaysAgo`, and rounded counts (`"5+ sites"`). Never send coordinates, addresses, `site_id`s, or `ref_id`s to the browser before payment.
- **Mobile:** Sticky bottom bar ("View location details").

### Stage labels & opportunity window colours

1. **Groundwork:** cleared land, levelling, excavation, foundation work (~12-month shelf life).
2. **Structure rising:** columns, slabs, or floors going up (~9-month shelf life).
3. **Structure standing:** frame up, walls, finishing, or occupation next (~4-month shelf life).
4. **Field-checked:** a **badge**, not a stage, shown only on physically verified sites.

| Colour | Time left | Label |
|---|---|---|
| Green | > 6 months | `6+ months` |
| Yellow | 3 to 6 months | `3–6 months` |
| Orange | 1 to 3 months | `1–3 months` |
| Red | ≤ 1 month | `1 month or less` |

## 5. Allocation rules (database)

- Each site belongs to **only one active order** at a time.
- `sitefindr.create_checkout_order` uses `FOR UPDATE OF s SKIP LOCKED` to atomically claim the nearest available approved sites within `p_radius_m`, sets `availability = 'held'` with `reserved_until = now() + interval '15 minutes'`, and inserts rows into `order_sites`.
- `sitefindr.confirm_order_paid` (called by `/api/webhooks/razorpay` on `payment.captured` / `order.paid`) flips the order to `paid` and sites to `locked` until `now() + lock_days`. If a hold lapsed before capture and fewer sites were locked than expected, it flags `needs_manual_reconcile = true`.
- `sitefindr.fail_order_payment` releases held sites on `payment.failed`.

## 6. Tech stack

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, TypeScript, MapLibre GL.
- **Database:** Self-hosted **Supabase** (Postgres + PostGIS) on Debian 13, accessed server-side via PostgREST (`src/lib/postgrest.ts` using `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, schema `sitefindr`) and Drizzle (`src/db/schema.ts`, `schemaFilter: ["sitefindr"]`).
- **Payments:** Razorpay (REST API order creation + HMAC-SHA256 webhook verification).
- **Email & Invoices:** Resend + Zoho Invoice.
- **Design:** Poppins ExtraBold (800) for logo/display, Montserrat SemiBold (600) for headings/body. Dark space theme (`#07090C`, `#082848`, `#083156`, `#0D263C`, `#FCFCFD`, `#0EA5E9`).

## 7. Data model (`sitefindr` schema)

Source of truth: `src/db/schema.ts`. All tables live in the **`sitefindr`** schema with RLS enabled and no public policies (`anon` and `authenticated` have zero grants; only `service_role` executes the RPCs):
- `pincodes`, `users`, `orders` (`order_ref` format `SF-XXXXXXXX`), `ref_counters`, `site_data` (`availability`: `available`, `held`, `locked`, `retired`, `not_a_site`), `order_sites`, `claims`, `lock_extensions`, `notify_requests`, `webhook_events`.
- Internal `ref_id` format: `BX` + `MMYY` + last 3 pin digits + 2 sequence letters (e.g., `BX1226028AA`), tracked in `ref_counters`. Never shown to buyers.

## 8. Current progress & remaining milestones

- **Done (Milestone 1 — DB & Data):** `sitefindr` schema, PostGIS, RLS, 4 RPCs (`get_preview_sites`, `create_checkout_order`, `confirm_order_paid`, `fail_order_payment`), Beltola (`781028`) seeded with 43 verified sites.
- **Done (Milestone 2 — Preview & Waitlist):** `/sites` interactive label-free MapLibre preview, 1 km / 3 km radius toggle, 500 m grid snap, `/api/preview`, and `/api/notify` (`notify_requests`).
- **Done (Milestone 3 — Checkout & Razorpay Test Mode):** `/checkout`, `/api/checkout`, `/api/webhooks/razorpay`, `/order/[orderRef]`, verified in Razorpay Test Mode.
- **Owner tasks pending:** Fill `FILL:` values in `src/lib/business.ts` for **Brixta Corporation**; confirm SAC code & GST rules with CA; import remaining Guwahati pin codes; whitelist live subdomain in Razorpay before switching from Test Mode to Live Mode.
- **Next — Milestone 4 (Emails & Invoices):** Resend order confirmation email + Zoho Invoice GST creation (CGST+SGST for Assam, IGST out-of-state) triggered from the payment webhook.
- **Next — Milestone 5 (Manual Delivery Back Office):** Protected `/admin` dashboard for paid undelivered orders, one-click CSV/KML export for Google My Maps, "Mark delivered", and shortfall/false-detection (`not_a_site`) management.
- **Next — Milestone 6 (Go-Live):** Live Razorpay keys & webhook, HTTPS subdomain deployment, RLS/security audit, mobile QA.
```[cite: 9]