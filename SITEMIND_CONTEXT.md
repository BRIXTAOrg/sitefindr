# SiteMind by Brixta: project context

Last updated: 2026-12-08. Keep this file current. Paste it at the start of any new working session.

Items marked **[CONFIRM]** are assumptions that the owner has not explicitly approved.

---

## 1. What this is

**SiteMind** is a self-serve product from **Brixta** (brixta.site, Guwahati, Assam) that sells **active construction site leads**: where a site is and roughly what stage it has reached. Sites are detected from satellite data. They are **not individually field-verified**.

- Buyers: dealers, contractors, and sales reps in cement, TMT, bricks, paint, PVC, electricals, tiles, interiors and furnishing.
- Mobile-first. Most buyers will be on phones.
- Small team. Delivery is **manual** for now. Automate later.
- Earlier direction (now dropped): enterprise sales to regional sales heads with field-verified dossiers. The landing page file `brixta_site_intelligence_landing.html` belongs to that idea and is obsolete.

## 2. Product and pricing (current model)

All prices are **base price + 18% GST**. GST is charged separately on the plan and on the lock add-on. The owner is GST-registered.

| Plan | Price (+GST) | Sites | Radius | Lock |
|---|---|---|---|---|
| Basic | ₹999 | 10 | 1 km | 15 days |
| Advanced | ₹1,699 | 20 | 1 km | 15 days |
| Super | ₹2,399 | 35 | 3 km | 15 days **[CONFIRM]** |
| Custom | contact us | any | any | any |

- **Lock add-on:** +₹299 (+GST) for a 30-day lock instead of 15, optional.
- **Lock** means the sites are exclusive to that buyer. They are not given to anyone else during the lock period.
- **Lock extension:** covers the **whole order**. It is only possible **while the lock is still active**. It is a one-time payment, with no recurring billing or auto-debit.
- **Reminder:** an email 3 days before the lock ends, with an "Extend for ₹299" link. A daily job finds orders by `locked_until` and sends it through Resend.
- **Delivery:** within **24 hours** of payment, by hand. A Google Sheet (order-scoped site number, location, coordinates, stage) and a Google My Maps link, sent by WhatsApp, email or both.

### Shortages and refunds

- If fewer sites exist in the chosen area than the plan needs, the buyer is told to pick another area or a smaller plan, or to buy **all available** sites as a partial pack.
- Partial pack price = sites available × the Basic per-site rate (about ₹99.90). Example: 8 sites is about ₹799. **[CONFIRM exact rounding]**
- If a buyer is delivered fewer sites than paid for, we either add sites from the same area or refund the missing sites. Refunds are the **full per-site price plus GST**, done **manually**. Razorpay does not return its fee.
- Claims: the buyer messages us on **WhatsApp and email** with the **order ID and transaction ID**, within **3 days of delivery**. A "Report an issue" link goes in the delivery email.
- **No refund for wrong sites.** If a delivered site turns out to be wasteland, a dump yard, a shed or a finished building, that is not refundable. Accuracy is about 70% and this must be stated plainly on the site and in the terms.

## 3. User flow

**Guest checkout is the default.** An account is optional.

1. **Landing.** The visitor enters a **pin code**.
2. **Preview page.** A map and a list of locked sites (see section 4).
3. **Checkout page.** One page with the plan (Basic preselected), the 30-day lock toggle, email, WhatsApp number, consent tick boxes, and optional GSTIN and state. The order summary shows base price, GST and total.
4. **Pay with Razorpay.**
5. **Success page.** Shows the order ID and "your sheet arrives within 24 hours". Offers optional account creation (email OTP via Resend).
6. **Confirmation email** with order ID, site count, pin code and area, and the transaction ID.
7. **Manual delivery** within 24 hours.

Returning users can log in with an email OTP to see past orders. A logged-in user follows the same flow.

### Data saved at checkout (before payment opens)

Email, WhatsApp number, consent, pin code, area name, selected site IDs (as JSON), plan, lock choice, amount, GSTIN and state if given. This is also the abandoned-cart record.

## 4. Preview page rules

- **Map:** MapLibre with a **label-free, street-layout-only style**: no text, no landmarks, no site markers. Tiles come from a free provider (MapTiler or Stadia free tier, or self-hosted Protomaps). Keep the OpenStreetMap credit visible.
- **Pin:** starts at the **centre of the pin code**. The user can drag it within a fixed distance of that centre (2 to 3 km **[CONFIRM]**). A **radius circle** is drawn on the map.
- On phones, prefer a fixed centre crosshair with the map moving under it, instead of dragging a tiny pin.
- **Snap the pin to a coarse grid (about 500 m)** so repeated small moves return the same list.
- **Rate-limit** searches per device and per number.
- **Never send coordinates or addresses to the browser before payment.** The preview API returns only: stage, opportunity window and area (pin code). A padlock icon over data that is still in the page is not acceptable.
- **No site tags** such as `BX/001/0001` in the preview. The list shows "Site 1, Site 2 ...". Deliver order-scoped numbering ("Site 1 to 10 of order 4821") after purchase.
- A **sticky bottom bar** on mobile: "View location details".
- Counts shown to the public are **rounded** ("8+ sites").

### Stage labels (coarse, because 10 m data cannot see exact stages)

1. **Groundwork:** cleared land, levelling, excavation, foundation work.
2. **Structure rising:** columns, slabs or floors going up.
3. **Structure standing:** frame up, walls, finishing or occupation next.
4. **Field-checked** is a **badge**, not a stage. Use it only for sites our team has visited, and exact stage may be shown for those.

Mark stages as **estimated** in the UI. Do not show precise stages such as "Slab Casting", "Plinth" or "Columns".

### Opportunity window colours (how long a site stays useful to a buyer)

| Colour | Time left | Notes |
|---|---|---|
| Green | more than 6 months to 1 year | |
| Yellow | 3 to 6 months | |
| Orange | 1 to 3 months | added to fill a gap in the owner's ranges **[CONFIRM]** |
| Red | about 1 month or less | do not sell red sites unless clearly stated |

- Always show the words too (for example "6+ months"), because colour alone is not accessible.
- Show a separate "detected X days ago".
- Shelf life depends on the stage and shrinks with days since detection. Exact numbers are to be defined **[TODO]**. Starting idea: Groundwork about 12 months, Structure rising about 9, Structure standing about 4.

### Hot zones

- A "High activity" label by **pin code**, with rounded counts. No packs.
- The rule stays private. Inputs include government projects, RERA-registered non-trade sites, and development permissions. Customers call us for details.

## 5. Allocation rules (database)

- Each site can belong to **only one active order** at a time.
- Person A buys 10 sites in an area and they are exclusive to A. Person B in the same area gets other sites.
- On payment, pick the **nearest available** sites and mark them sold to that order **in one database transaction**, so two simultaneous payments cannot take the same site.
- If an order comes up short, handle it by hand (section 2).
- A short hold on sites during checkout (about 15 minutes) is recommended **[CONFIRM]**.
- When `locked_until` passes, the sites return to the pool.

## 6. Payments, invoices and tax

- **Razorpay.** Create the order on the **server** and compute the price on the server, never trust the browser. Verify the payment signature. Mark the order paid from the **webhook**, because mobile UPI often leaves the browser.
- **Zoho Invoice** for GST invoices, created from the payment webhook. CGST+SGST or IGST depends on the buyer's state.
- GST: 18% on the plan and, separately, on the lock add-on. Show the breakdown at checkout, for example "₹999 + ₹179.82 GST = ₹1,178.82".
- **Refunds** include GST and are manual. A credit note is needed. **Confirm with the CA:** the service code (SAC), invoice numbering, credit-note process, and partial refunds.
- Razorpay account activation needs live pages for: terms, privacy, refund and cancellation, delivery policy, contact details and pricing. **[TODO later]**

## 7. Tech stack

- **Frontend:** Next.js (App Router), Tailwind v4, shadcn components, TypeScript.
- **Database:** self-hosted **Supabase** (Postgres), **PostGIS** for radius queries, **Drizzle** for schema and migrations.
- **Email and OTP:** Resend.
- **Payments:** Razorpay. **Invoices:** Zoho Invoice.
- **Maps:** MapLibre with free tiles.
- **Design:** Poppins ExtraBold (800) for the logo and display, Montserrat SemiBold (600) for headings and text. Dark "space" theme. Palette: charcoal `#07090C` and `#0B0E12`, navy `#082848`, `#083156`, `#0D263C`, white `#FCFCFD`, accent `#0EA5E9`.

## 8. Data model

The source of truth is `src/db/schema.ts` **in the owner's repo** (Drizzle, Postgres + PostGIS). The copy that came with this file may be older, so check the repo first. All tables live in a dedicated Postgres schema called **`sitemind`**, not `public` (10 tables, with enums including `claim_status` and `lock_extension_status`). `drizzle.config.ts` uses `schemaFilter: ["sitemind"]`. Core tables: `pincodes`, `users`, `orders`, `ref_counters`, `site_data`, `order_sites`, plus claims, lock extensions and others added by the owner. Still to confirm: `notify_requests` (pin codes with no coverage) and admin access.

### Schema decisions so far (2026-12-08; draft in `src/db/schema.ts`)
- No accounts, no OTP, no Supabase Auth. Guest checkout only. A customer is known by email (unique, case-insensitive). No username.
- Chain: `users 1-* orders 1-* order_sites *-1 site_data`. No direct users-to-sites key.
- IDs are integer identity columns. Orders also get a random `order_ref` for emails and claim links (the integer `order_id` is guessable, so never put it in a link).
- `ref_id` is an internal label (`BX` + MMYY + last 3 pin digits + 2 sequence letters), generated in code from a counter table inside the transaction. Never shown to buyers. Buyers see "Site 1..N" per order.
- Availability lives on the site: `availability` (available, held, locked, retired) + `reserved_until` + `reserved_order_id`. A site is sellable if approved, not retired, and available or past `reserved_until`. A single atomic `UPDATE ... WHERE sellable RETURNING` claims sites, so two buyers can never get the same one. `order_sites` is the history.
- Checkout hold about 15 minutes; payment webhook turns it into a lock until `orders.locked_until`.
- Site availability has five values: `available`, `held`, `locked`, `retired`, `not_a_site`. `not_a_site` marks false detections (wasteland, dump yard, shed, finished building). It may or may not have been sold before. It is never sold again, with an optional `not_site_reason`.
- Re-detection matches any non-retired site (available, held, locked **and not_a_site**) so a locked site is never duplicated into a new sellable row and a known false detection does not come back as a new site. A `not_a_site` match stays `not_a_site`. A retired site that reappears becomes a new row.
- Coordinates are PostGIS geometry. Orders keep a snapshot of email, WhatsApp, GSTIN and state.
- RLS on, with no public policies. The browser must never read `site_data` directly.

## 9. Detection pipeline (Google Earth Engine)

Scripts (JavaScript, GEE Code Editor, free datasets), by the owner and Claude:
- `brixta_early_type1.js` (v1.4): **cleared plots and early groundwork.** Has a dense urban mode and a "diagnose a known site" button.
- `brixta_ongoing_type2.js` (v1.3): **ongoing construction** from Sentinel-1 radar. Has a diagnose button.

What we learned:
- Accuracy is about **70%** at best. Common false positives: sheds, tents, cleared-only plots, finished houses, boundary walls.
- Free 10 m data cannot identify exact stages. It cannot see a single small room.
- Type 1 works reasonably on cleared plots, including in the city.
- Type 2 compares to the same season last year, so it **cannot see long-running construction** or floors added to existing buildings. Chaining Type 1 into Type 2 (tracking sites found early) is the realistic fix.
- Open Buildings Temporal ends 2023-06-30, so it is a baseline only.
- Commercial use needs a **paid Earth Engine commercial licence** (the owner will take it).
- The owner has **1,500+ sites across about 10 Guwahati pin codes**. These must be imported into Supabase and reviewed before going live.
- Suggested mapping: E1 and E2 to **Groundwork**, G1 to **Structure rising**, G2 to **Structure standing**, G3 needs human review **[CONFIRM]**.

## 10. Current state of the website (src, untested)

Built: home page (dark space theme, pin code form, plot highlight on the drone photo), `/plans` (four plan cards, 30-day lock toggle, pin code, ordering through WhatsApp for now), about, contact, privacy, terms (all dark theme). Components: `navBar`, `footer`, `legalPage`, `link-button`, `pinForm`, `planCards`. `lib/plans.ts` holds plan data.

Images in `public/`: `nasa_earth.jpg`, `unsplash_site_pic.jpg`, and `public/field/` (three field photos with metadata stripped and a phone number blurred).

Notes:
- The shadcn `button.tsx` has no `asChild`, so links styled as buttons use `LinkButton`.
- The code has not been run. Expect small fixes.
- **Legal pages (done 2026-12-08, for Razorpay activation):** `/terms`, `/privacy`, `/refund-policy` (Cancellation and Refund), `/shipping-policy` (Delivery), contact page with business and grievance officer details, about page with registered name and start year, footer links on every page, `/plans` as pricing details with GST shown. Business details live in `src/lib/business.ts`: every `FILL:` value must be replaced before submitting to Razorpay. Have a lawyer review the text.
- **Checkout (to build):** must show a tick box linking Terms, Privacy and Refund policy before the Pay button.
- **Still to update:** `/plans` should become the checkout step, and the pin code form should go to the preview page.

## 11. Principles

- Be honest in copy: satellite-detected, not individually visited, stage is an estimate, accuracy about 70%, coverage drops in monsoon cloud. Do not say "real time" or "100% verified".
- Never expose site coordinates before payment.
- Strip photo metadata (GPS) and personal details (names, phone numbers) from anything public.
- Keep operations manual until volume justifies automation.

## 12. Remaining work, from the user flow to payment and delivery

Done so far: marketing site and policy pages (untested), draft schema. Everything below is still to do. Order matters: each milestone depends on the one before. Do not change a decision in sections 2 to 8 without asking the owner.

### Before or alongside building (owner tasks)
- Fill every `FILL:` value in `src/lib/business.ts` (legal name, GSTIN, address, start year, hours, grievance officer).
- Ask the CA: service code (SAC), invoice numbering, credit notes for refunds, partial refunds.
- Apply for Razorpay activation (needs live policy pages and business details). Use **test mode** until approved.
- Take the Earth Engine commercial licence. Set up Resend (sending domain, SPF and DKIM) and a Zoho Invoice account.
- Decide: Super plan lock days, shelf life per stage, pin drag distance, checkout hold length, whether to keep `phone`.
- Have a lawyer read the terms, privacy, refund and delivery pages. Check the "about 70%" figure against real measurements.

### Milestone 1: database and data
1. Enable PostGIS, run Drizzle migrations, turn on row-level security on every table with no public policies, and connect only from the server. Never expose `site_data` through the public Supabase API.
   - Enabling PostGIS creates `spatial_ref_sys` (table) and `geometry_columns` and `geography_columns` (views) in `public`. They are normal. Do not delete them.
   - The app tables are in the `sitemind` schema, which the Supabase Data API does not expose unless it is added to `PGRST_DB_SCHEMAS`. Never add it. The app talks to Postgres directly through Drizzle.
   - Turn on row-level security on every table in `sitemind` (no policies) and make sure `anon` and `authenticated` have no grants there. Check with `select grantee, privilege_type from information_schema.role_table_grants where table_schema = 'sitemind' and grantee in ('anon','authenticated');` (should return no rows).
   - Make sure no leftover app tables or enum types remain in `public` from earlier attempts.
   - `schemaFilter: ["sitemind"]` already keeps drizzle-kit away from the PostGIS objects in `public`. If the `geometry` type is not found during migration, qualify it (`public.geometry(Point,4326)`, or `extensions.` if PostGIS lives there).
2. Seed `pincodes` (area name, district, centre point, `is_live`) for the ~10 Guwahati pin codes.
3. Write the site importer: map scan results to stage (E1 and E2 to Groundwork, G1 to Structure rising, G2 to Structure standing, G3 needs review), set `detected_at`, `window_ends_at`, `review = pending`. Generate `ref_id` in code with the `ref_counters` row updated in the same transaction. Human review before any site is `approved`.
4. Re-detection matching: match within about 30 m against every non-retired site, including held, locked and `not_a_site`. Update `last_seen_at`. A `not_a_site` match stays `not_a_site`.
5. Add the missing tables (`claims`, `lock_extensions`, `notify_requests`, webhook event log).

### Milestone 2: pin code entry and preview page
1. Home page pin code form goes to the preview route (`/sites?pin=781005`). Validate 6 digits and that the pin code is live.
2. Uncovered or low-coverage pin codes: show what exists, offer smaller plan or another area, and a "notify me" WhatsApp number capture.
3. Map with MapLibre and a street-only, label-free style. Pick a free tile provider (MapTiler or Stadia free tier, or self-hosted Protomaps) and keep the OpenStreetMap credit. Pin starts at the pin code centre, draggable within the fixed distance, radius circle on top. On phones use a fixed centre crosshair.
4. Server API for the preview. It snaps the pin to about 500 m cells, rate-limits by IP and device, and returns only: "Site 1..N", stage, opportunity-window colour and wording, "detected X days ago", and rounded counts. **No coordinates, addresses, `site_id`s or `ref_id`s.** Select the nearest sellable sites (see the sellable rule in `schema.ts`).
5. Mobile-first list with padlock icons, sticky "View location details" bar, hot-zone "High activity" label (rule private), freshness colours with words (green 6 months to 1 year, yellow 3 to 6, orange 1 to 3, red about 1 month or less).
6. The preview does not hold sites. Holding starts at checkout.

### Milestone 3: checkout and payment (Razorpay test mode first)
1. Checkout page: plan selector (Basic preselected), 30-day lock toggle, price breakdown with GST shown separately for plan and lock, email (with a confirm step), WhatsApp number (E.164, default +91), required tick boxes linking Terms, Privacy and Refund policy, optional WhatsApp marketing opt-in, optional GSTIN and billing state. Disable plans bigger than the available sites. Offer "get all N" at the Basic per-site rate.
2. `POST /api/checkout` on the server: upsert the user by email; compute all prices on the server; run the claim query inside one transaction (hold about 15 minutes); create the order (`created`), `order_sites` (`held`) with `site_no`, and a random `order_ref`; create the Razorpay order in paise with the receipt set to `order_ref`. Retrying must reuse the same order.
3. Razorpay Checkout on the client. The browser success callback only redirects to the success page; it must not mark anything paid.
4. Webhook endpoint: verify the signature, handle `payment.captured` and `order.paid` idempotently, set the order `paid`, set sites `locked` until `locked_until`, store the payment ID. Handle `payment.failed`. Handle a payment that arrives after the hold expired and the site was taken: flag the order for manual fix or refund.
5. Success page showing `order_ref` and "your sites arrive within 24 hours".
6. Test the double-sell race with parallel requests. Test UPI app switching on a real phone.

### Milestone 4: emails and invoices
1. Resend: order confirmation (order ref, plan, site count, pin code and area, amounts, transaction ID, policy links, "Report an issue" link prefilled with the order ref).
2. Zoho Invoice: create the GST invoice from the webhook (CGST and SGST for Assam, IGST for other states, using the buyer's GSTIN and state) and email it. Credit notes for refunds.

### Milestone 5: manual delivery back office
1. Simple protected admin (a single shared login is enough to start).
2. List of paid, undelivered orders with their allocated sites.
3. One-click CSV and KML export (site number, location, coordinates, stage) for Google My Maps. Owner builds the Google Sheet and My Maps link by hand, sends by WhatsApp and/or email within 24 hours, then clicks "Mark delivered" (sets `delivered_at`, sends the delivery email).
4. Claims screen: record a shortfall claim within 3 days of delivery, add top-up sites or issue a refund (full site price plus GST, manual, credit note), mark false detections `not_a_site` with a reason. No refund for wrong sites.

### Milestone 6: go-live checklist
- Business details filled, policies reviewed, Razorpay activated and live keys set, Zoho and Resend working, webhook URL public over HTTPS.
- RLS verified, no coordinates in any browser response or bundle, rate limits on, backups on, secrets in environment variables only.
- Hosting and domain or subdomain chosen. Test on low-end Android phones.
- Privacy policy updated for anything new (logs, rate limiting, any analytics).

### Later (after launch)
- Lock extension: daily job finds orders ending in 3 days, Resend email with an "Extend for ₹299 + GST" link, a normal one-time payment for the whole order, only while the lock is still active.
- Expiry cleanup job (tidy only; correctness already comes from `reserved_until`).
- Hot zone calculation, optional "I sell..." stage filter, one free site for new WhatsApp numbers, 60-day stage-change follow-up, WhatsApp Business API for automatic delivery, optional magic-link order history.
- Improve detection: chain Type 1 into Type 2 tracking, use `not_a_site` reasons to tune the scripts.

## 13. Open items
- Super plan lock days. Shelf life per stage. Pin drag distance. Checkout hold time. Keep or drop `phone`.
- Map tile provider. Hosting. GST invoice details (CA). Cancellation-before-delivery rule, support hours and grievance officer name.
- Hot zone rule (private).

## 14. Notes for any AI or developer continuing this project
- Read this whole file first. `src/db/schema.ts` is the source of truth for the database.
- The marketing and policy pages were written without being run. Expect small fixes.
- `button.tsx` has no `asChild`; use `LinkButton` (`src/components/ui/link-button.tsx`).
- Keep the copy honest: satellite-detected, not individually visited, stage is an estimate, accuracy about 70%. Never write "real time" or "100% verified".
- Never send coordinates or addresses to the browser before payment.
- Keep prices server-side. Show prices as base price + 18% GST.
- Ask the owner before changing any decision recorded above.