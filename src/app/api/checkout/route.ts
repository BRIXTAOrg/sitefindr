import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";

// Test
// const PLANS = {
//   basic: { basePaise: 100, maxSites: 10, radiusM: 1000 },
//   advanced: { basePaise: 100, maxSites: 20, radiusM: 1000 },
//   super: { basePaise: 100, maxSites: 35, radiusM: 3000 },
// } as const;
// const LOCK_ADDON_PAISE = 100;

const PLANS = {
  basic: { basePaise: 99900, maxSites: 10, radiusM: 1000 },
  advanced: { basePaise: 169900, maxSites: 20, radiusM: 1000 },
  super: { basePaise: 239900, maxSites: 35, radiusM: 3000 },
} as const;
const LOCK_ADDON_PAISE = 29900;

function generateOrderRef(): string {
  // Non-guessable 8-char alphanumeric ref, e.g. SM-8F3K9A2B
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

    const rawWa = String(body.whatsapp || "").replace(/\s+/g, "");
    const whatsapp = rawWa.startsWith("+") ? rawWa : `+91${rawWa.replace(/^0+/, "")}`;
    if (!/^\+[0-9]{8,15}$/.test(whatsapp)) {
      return NextResponse.json({ error: "Enter a valid WhatsApp number." }, { status: 400 });
    }

    if (!body.acceptedTerms) {
      return NextResponse.json({ error: "Please accept the terms and policies." }, { status: 400 });
    }

    const lock30 = Boolean(body.lock30);
    const lockDays = lock30 ? 30 : 15;

    // Server-side GST calculation (18% separately on plan and lock add-on)
    const planGstPaise = Math.round(plan.basePaise * 0.18);
    const lockBasePaise = lock30 ? LOCK_ADDON_PAISE : 0;
    const lockGstPaise = lock30 ? Math.round(LOCK_ADDON_PAISE * 0.18) : 0;

    const totalBasePaise = plan.basePaise + lockBasePaise;
    const totalGstPaise = planGstPaise + lockGstPaise;
    const grandTotalPaise = totalBasePaise + totalGstPaise;

    const lat = typeof body.lat === "number" && !Number.isNaN(body.lat) ? body.lat : null;
    const lng = typeof body.lng === "number" && !Number.isNaN(body.lng) ? body.lng : null;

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
          p_gstin: body.gstin ? String(body.gstin).toUpperCase() : null,
          p_billing_state: body.billingState ? String(body.billingState) : null,
          p_whatsapp_opt_in: Boolean(body.whatsappOptIn),
          p_lat: lat,
          p_lng: lng,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("NO_SITES_AVAILABLE")) {
        return NextResponse.json(
          { error: "No unlocked sites are currently available in this circle. Try moving the map or picking another pin code." },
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

    // 3. Attach razorpay_order_id to sitefindr.orders
    await pgrst(`orders?order_id=eq.${claimResult.order_id}`, {
      method: "PATCH",
      body: { razorpay_order_id: rzpOrder.id },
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