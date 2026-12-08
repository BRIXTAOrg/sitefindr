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

## 8. Draft data model (not final)

- `sites`: id, geom (PostGIS point), pincode, area_name, stage (enum of 3), detected_at, source (scan id), shelf_life_ends_at, status (available, locked, retired), field_checked (bool).
- `orders`: id, public_order_no, email, whatsapp, consent flags, pincode, area_name, plan, lock_days, base_amount, gst_amount, total, gstin, state, razorpay_order_id, razorpay_payment_id, status, delivered_at, locked_until.
- `order_sites`: order_id, site_id, order_site_number (unique per site per active order).
- `customers`: optional accounts, email.
- `pincode_centres`: pincode, lat, lon.
- `claims`: order_id, type (shortfall), count, created_at, resolved.
- Admin and audit tables to be decided.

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
- **Needs updating to the current model:** price text must read "+ GST"; `/plans` should become the checkout step; the pin code form should go to the preview page; the privacy policy and terms still contain old Brixta text and must be rewritten for payments, WhatsApp consent, refunds and the "not verified, about 70% accurate" statement.

## 11. Principles

- Be honest in copy: satellite-detected, not individually visited, stage is an estimate, accuracy about 70%, coverage drops in monsoon cloud. Do not say "real time" or "100% verified".
- Never expose site coordinates before payment.
- Strip photo metadata (GPS) and personal details (names, phone numbers) from anything public.
- Keep operations manual until volume justifies automation.

## 12. Build order

1. Drizzle schema and import of detected sites.
2. Preview page with map and list.
3. Checkout with Razorpay.
4. Emails and GST invoices.
5. Admin screen: paid orders, allocated sites, delivery sheet and KML/CSV export for My Maps.
6. Optional accounts, lock extension and reminders.

## 13. Open items

- Super plan lock days. Shelf life per stage. Pin drag distance. Checkout hold time.
- CA questions (SAC code, credit notes, partial refunds).
- Razorpay activation and policy pages. Zoho integration. Admin screen.
- Hot zone rule (private).
- Rewrite privacy and terms. Update copy to "+ GST".
- Ideas parked for later: "I sell..." selector to filter by stage, one free site for new WhatsApp numbers, a 60-day stage-change follow-up, auto-delivery by WhatsApp Business API.
