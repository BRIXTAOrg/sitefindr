import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";
  const eventId = req.headers.get("x-razorpay-event-id") || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RZP_TEST_WEBHOOK_SECRET!;

  // 1. Verify HMAC-SHA256 signature
  const expectedSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const sigValid =
    signature.length === expectedSig.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig));

  if (!sigValid) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  const payload = JSON.parse(rawBody);
  const eventType: string = payload.event || "unknown";
  const dedupeId =
    eventId ||
    `${eventType}_${payload?.payload?.payment?.entity?.id || payload?.payload?.order?.entity?.id || Date.now()}`;

  try {
    // 2. Idempotency check in sitefindr.webhook_events
    const existing = await pgrst<{ event_id: number; processed_at: string | null }[]>(
      `webhook_events?provider=eq.razorpay&provider_event_id=eq.${encodeURIComponent(dedupeId)}&select=event_id,processed_at`
    );

    if (existing.length > 0 && existing[0].processed_at) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    let webhookRowId = existing[0]?.event_id;
    if (!webhookRowId) {
      const inserted = await pgrst<{ event_id: number }[]>("webhook_events", {
        method: "POST",
        body: {
          provider: "razorpay",
          provider_event_id: dedupeId,
          event_type: eventType,
          payload,
        },
      });
      webhookRowId = inserted[0]?.event_id;
    }

    // 3. Handle payment events
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const rzpOrderId: string | undefined = paymentEntity?.order_id || orderEntity?.id;
    const rzpPaymentId: string | undefined = paymentEntity?.id;

    let linkedOrderId: number | null = null;

    if ((eventType === "payment.captured" || eventType === "order.paid") && rzpOrderId && rzpPaymentId) {
      const confirmRes = await pgrst<{
        found: boolean;
        order_id?: number;
        needs_manual_reconcile?: boolean;
      }>("rpc/confirm_order_paid", {
        method: "POST",
        body: {
          p_razorpay_order_id: rzpOrderId,
          p_razorpay_payment_id: rzpPaymentId,
        },
      });

      linkedOrderId = confirmRes.order_id ?? null;

      if (confirmRes.needs_manual_reconcile) {
        console.warn("ORDER NEEDS MANUAL RECONCILE (hold lapsed before capture):", confirmRes);
      }
    } else if (eventType === "payment.failed" && rzpOrderId) {
      await pgrst("rpc/fail_order_payment", {
        method: "POST",
        body: { p_razorpay_order_id: rzpOrderId },
      });
    }

    // 4. Mark webhook processed
    if (webhookRowId) {
      await pgrst(`webhook_events?event_id=eq.${webhookRowId}`, {
        method: "PATCH",
        body: {
          order_id: linkedOrderId,
          processed_at: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 });
  }
}