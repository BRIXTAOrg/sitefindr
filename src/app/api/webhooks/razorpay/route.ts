import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { pgrst } from "@/lib/postgrest";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createZohoGstInvoicePdf } from "@/lib/zoho-invoice";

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
        already_paid?: boolean;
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

      // Send confirmation email once on first transition to paid
      if (confirmRes.found && !confirmRes.already_paid && linkedOrderId) {
        try {
          const orders = await pgrst<
            Array<{
              order_ref: string;
              email_at_order: string;
              whatsapp_at_order: string;
              pincode: string;
              plan: string;
              site_count: number;
              lock_days: number;
              base_amount_paise: number;
              gst_amount_paise: number;
              gstin: string | null;
              billing_state: string | null;
            }>
          >(`orders?order_id=eq.${linkedOrderId}&limit=1`);

          if (orders[0]) {
            const o = orders[0];
            let invoicePdf: Buffer | null = null;

            try {
              invoicePdf = await createZohoGstInvoicePdf({
                orderRef: o.order_ref,
                paymentId: rzpPaymentId,
                email: o.email_at_order,
                whatsapp: o.whatsapp_at_order,
                pincode: o.pincode,
                plan: o.plan,
                siteCount: o.site_count,
                lockDays: o.lock_days,
                basePaise: o.base_amount_paise,
                gstPaise: o.gst_amount_paise,
                gstin: o.gstin,
                billingState: o.billing_state,
              });
            } catch (zohoErr) {
              console.error("Zoho Invoice generation failed:", zohoErr);
            }

            await sendOrderConfirmationEmail({
              to: o.email_at_order,
              orderRef: o.order_ref,
              paymentId: rzpPaymentId,
              plan: o.plan,
              siteCount: o.site_count,
              pincode: o.pincode,
              lockDays: o.lock_days,
              basePaise: o.base_amount_paise,
              gstPaise: o.gst_amount_paise,
              invoicePdf,
            });
          }
        } catch (emailErr) {
          console.error("Post-payment email dispatch error:", emailErr);
        }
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