import { pgrst } from "@/lib/postgrest";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createZohoGstInvoicePdf } from "@/lib/zoho-invoice";

export async function reconcileCapturedPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string
) {
  const confirmRes = await pgrst<{
    found: boolean;
    already_paid?: boolean;
    order_id?: number;
    needs_manual_reconcile?: boolean;
  }>("rpc/confirm_order_paid", {
    method: "POST",
    body: {
      p_razorpay_order_id: razorpayOrderId,
      p_razorpay_payment_id: razorpayPaymentId,
    },
  });

  if (confirmRes.needs_manual_reconcile) {
    console.warn("ORDER NEEDS MANUAL RECONCILE (hold lapsed before capture):", confirmRes);
  }

  if (confirmRes.found && !confirmRes.already_paid && confirmRes.order_id) {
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
      >(`orders?order_id=eq.${confirmRes.order_id}&limit=1`);

      if (orders[0]) {
        const o = orders[0];
        let invoicePdf: Buffer | null = null;

        try {
          invoicePdf = await createZohoGstInvoicePdf({
            orderRef: o.order_ref,
            paymentId: razorpayPaymentId,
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
          paymentId: razorpayPaymentId,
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

  return confirmRes;
}

export async function verifyPendingOrderWithRazorpay(razorpayOrderId: string) {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.RZP_TEST_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.RZP_TEST_KEY_SECRET;
  if (!keyId || !keySecret || !razorpayOrderId) return false;

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/orders/${razorpayOrderId}/payments`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });

  if (!res.ok) return false;

  const data = (await res.json()) as {
    items?: Array<{ id: string; status: string }>;
  };

  const captured = data.items?.find((p) => p.status === "captured");
  if (!captured) return false;

  const result = await reconcileCapturedPayment(razorpayOrderId, captured.id);
  return Boolean(result.found);
}