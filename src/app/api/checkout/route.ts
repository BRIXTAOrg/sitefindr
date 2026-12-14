import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";
import { sanitizeAttribution } from "@/lib/analytics/sanitize";

const PLANS = {
  trial: { basePaise: 4900, maxSites: 1, radiusM: 1000, allowLock30: false },
  basic: { basePaise: 99900, maxSites: 10, radiusM: 1000, allowLock30: true },
  advanced: { basePaise: 169900, maxSites: 20, radiusM: 1000, allowLock30: true },
  super: { basePaise: 239900, maxSites: 35, radiusM: 3000, allowLock30: true },
} as const;

const LOCK_ADDON_PAISE = 29900;
const GSTIN_REGEX = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;

type NearbyPinRow = {
  pincode: string;
  area_name: string;
  sellable_count: number;
};

function normalizeWhatsapp(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length === 13 && digits.startsWith("910")) return `+91${digits.slice(3)}`;
  if (digits.length === 14 && digits.startsWith("9191")) return `+91${digits.slice(4)}`;
  if (hasPlus) return `+${digits}`;
  return `+91${digits.replace(/^0+/, "")}`;
}

function generateOrderRef(): string {
  // Non-guessable 8-char alphanumeric ref, e.g. SF-8F3K9A2B
  return `SF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const planKey = String(body.plan || "").toLowerCase() as keyof typeof PLANS;
    const plan = PLANS[planKey];
    if (!plan) {
      return NextResponse.json({ error: "Invalid plan selected." }, { status: 400 });
    }

    const pincode = String(body.pincode || "").trim();
    if (!/^[0-9]{6}$/.test(pincode)) {
      return NextResponse.json({ error: "Enter a valid 6-digit pin code." }, { status: 400 });
    }

    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const whatsapp = normalizeWhatsapp(String(body.whatsapp || ""));
    const validIndianWa = whatsapp.startsWith("+91")
      ? /^\+91[6-9][0-9]{9}$/.test(whatsapp)
      : /^\+[1-9][0-9]{7,14}$/.test(whatsapp);
    if (!validIndianWa) {
      return NextResponse.json({ error: "Enter a valid WhatsApp number." }, { status: 400 });
    }

    const gstin = body.gstin ? String(body.gstin).trim().toUpperCase() : null;
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      return NextResponse.json({ error: "Enter a valid 15-character GSTIN." }, { status: 400 });
    }

    if (!body.acceptedTerms) {
      return NextResponse.json({ error: "Please accept the terms and policies." }, { status: 400 });
    }

    const attribution = sanitizeAttribution(body.attribution);

    const lock30 = plan.allowLock30 ? Boolean(body.lock30) : false;
    const lockDays = lock30 ? 30 : 15;

    // Server-side GST calculation (18% separately on plan and lock add-on)
    const planGstPaise = Math.round(plan.basePaise * 0.18);
    const lockBasePaise = lock30 ? LOCK_ADDON_PAISE : 0;
    const lockGstPaise = lock30 ? Math.round(LOCK_ADDON_PAISE * 0.18) : 0;

    const totalBasePaise = plan.basePaise + lockBasePaise;
    const totalGstPaise = planGstPaise + lockGstPaise;
    const grandTotalPaise = totalBasePaise + totalGstPaise;

    // Never allow browser coordinates to influence trial selection
    const lat =
      planKey !== "trial" && typeof body.lat === "number" && !Number.isNaN(body.lat)
        ? body.lat
        : null;
    const lng =
      planKey !== "trial" && typeof body.lng === "number" && !Number.isNaN(body.lng)
        ? body.lng
        : null;

    const orderRef = generateOrderRef();

    // 1. Create order + hold sites atomically in Postgres
    let claimResult: {
      order_id: number;
      order_ref: string;
      site_count: number;
      total_paise: number;
    };

    try {
      claimResult = await pgrst("rpc/create_checkout_order", {
        method: "POST",
        body: {
          p_order_ref: orderRef,
          p_email: email,
          p_whatsapp: whatsapp,
          p_pincode: pincode,
          p_plan: planKey,
          p_max_sites: plan.maxSites,
          p_radius_m: plan.radiusM,
          p_lock_days: lockDays,
          p_base_paise: totalBasePaise,
          p_gst_paise: totalGstPaise,
          p_gstin: gstin,
          p_billing_state: body.billingState ? String(body.billingState).trim() : null,
          p_whatsapp_opt_in: Boolean(body.whatsappOptIn),
          p_lat: lat,
          p_lng: lng,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";

      if (msg.includes("TRIAL_ALREADY_USED")) {
        return NextResponse.json(
          {
            code: "TRIAL_ALREADY_USED",
            error:
              "This WhatsApp number or email has already used the ₹49 trial pack. Choose Basic, Advanced, or Super to order another pack.",
          },
          { status: 409 }
        );
      }

      if (msg.includes("NO_SITES_AVAILABLE")) {
        const nearbyRows = await pgrst<NearbyPinRow[]>(
          `rpc/get_nearby_live_pincode?p_pin=${encodeURIComponent(pincode)}`,
          { method: "GET" }
        ).catch(() => []);
        const nearby = nearbyRows[0] ?? null;

        const baseMsg =
          planKey === "trial"
            ? `No unlocked sites are currently available in pin code ${pincode}.`
            : `No unlocked sites are currently available in this circle for pin code ${pincode}.`;

        const suggestionText = nearby
          ? ` Try nearby pin code ${nearby.pincode} (${nearby.area_name}, ${nearby.sellable_count} sites available).`
          : " Try another live Guwahati pin code.";

        return NextResponse.json(
          {
            code: "NO_SITES_AVAILABLE",
            error: `${baseMsg}${suggestionText}`,
            suggestedPincode: nearby
              ? {
                  pincode: nearby.pincode.trim(),
                  areaName: nearby.area_name,
                  sellableCount: nearby.sellable_count,
                }
              : null,
          },
          { status: 409 }
        );
      }

      if (msg.includes("PIN_NOT_LIVE")) {
        return NextResponse.json({ error: "This pin code is not live yet." }, { status: 400 });
      }

      throw err;
    }

    // 2. Create Razorpay Order via REST API (zero deps)
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.RZP_TEST_API_KEY!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.RZP_TEST_KEY_SECRET!;
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: grandTotalPaise,
        currency: "INR",
        receipt: orderRef,
        notes: {
          order_ref: orderRef,
          pincode,
          plan: planKey,
          held_sites: String(claimResult.site_count),
        },
      }),
    });

    if (!rzpRes.ok) {
      const rzpErr = await rzpRes.text();
      console.error("Razorpay order creation failed:", rzpErr);
      return NextResponse.json({ error: "Payment gateway error. Please retry." }, { status: 502 });
    }

    const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };

    // 3. Attach razorpay_order_id + sanitized attribution to sitefindr.orders (covers trial & all plans)
    await pgrst(`orders?order_id=eq.${claimResult.order_id}`, {
      method: "PATCH",
      body: {
        razorpay_order_id: rzpOrder.id,
        utm_source: attribution.utm_source,
        utm_medium: attribution.utm_medium,
        utm_campaign: attribution.utm_campaign,
        utm_content: attribution.utm_content,
        utm_term: attribution.utm_term,
        landing_path: attribution.landing_path,
        referrer_host: attribution.referrer_host,
      },
    });

    return NextResponse.json({
      orderRef,
      razorpayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId,
      heldSiteCount: claimResult.site_count,
    });
  } catch (err) {
    console.error("Checkout API error:", err);
    return NextResponse.json({ error: "Unexpected checkout error." }, { status: 500 });
  }
}