import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, MessageSquare } from "lucide-react";
import { pgrst } from "@/lib/postgrest";
import { verifyPendingOrderWithRazorpay } from "@/lib/reconcile-order";
import { WHATSAPP } from "@/lib/plans";
import TrackOnMount from "@/components/analytics/TrackOnMount";

type OrderRow = {
  order_ref: string;
  plan: string;
  site_count: number;
  lock_days: number;
  pincode: string;
  status: "created" | "paid" | "delivered" | "cancelled" | "refunded";
  base_amount_paise: number;
  gst_amount_paise: number;
  razorpay_order_id: string | null;
};

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ orderRef: string }>;
}) {
  const { orderRef } = await params;

  if (!/^S[MF]-[A-Z0-9]{6,12}$/.test(orderRef)) {
    notFound();
  }

  const queryPath = `orders?order_ref=eq.${encodeURIComponent(
    orderRef
  )}&select=order_ref,plan,site_count,lock_days,pincode,status,base_amount_paise,gst_amount_paise,razorpay_order_id`;

  let rows = await pgrst<OrderRow[]>(queryPath).catch(() => []);
  let order = rows[0];
  if (!order) {
    notFound();
  }

  if (order.status === "created" && order.razorpay_order_id) {
    const reconciled = await verifyPendingOrderWithRazorpay(order.razorpay_order_id);
    if (reconciled) {
      rows = await pgrst<OrderRow[]>(queryPath).catch(() => rows);
      order = rows[0] ?? order;
    }
  }

  const isPaid = order.status === "paid" || order.status === "delivered";
  const isTrial = order.plan === "trial";
  const siteSummary = isTrial
    ? "1 qualified site locked"
    : `${order.site_count} ${order.site_count === 1 ? "site" : "sites"} locked`;

  const totalRupees = ((order.base_amount_paise + order.gst_amount_paise) / 100).toLocaleString(
    "en-IN",
    { minimumFractionDigits: 2 }
  );

  const waMessage = encodeURIComponent(
    `Hi SiteFindr, I just placed order ${order.order_ref} (${order.plan}) for Pin ${order.pincode} (${order.site_count} ${order.site_count === 1 ? "site" : "sites"}).`
  );
  const waHref = `https://wa.me/${WHATSAPP}?text=${waMessage}`;

  return (
    <main
      data-clarity-mask="True"
      className="min-h-dvh bg-obsidian text-ink flex items-center justify-center px-4 sm:px-5 py-10 sm:py-16"
    >
      {isPaid && <TrackOnMount event="payment_success" tags={{ plan: order.plan }} />}

      <div className="max-w-lg w-full p-5 sm:p-8 bg-navy-logo border border-white/15 rounded-sm space-y-5 sm:space-y-6">
        <div className="space-y-2.5 sm:space-y-3">
          <CheckCircle2 className="w-8 h-8 text-accent" />
          <p className="eyebrow">
            {order.status === "created" ? "Payment Processing" : "Order Confirmed"}
          </p>
          <h1 className="font-display text-2xl md:text-3xl">
            <span className="font-light text-white/85">Order </span>
            <span className="font-extrabold text-ink">{order.order_ref}</span>
          </h1>
        </div>

        <div className="p-4 bg-obsidian border border-white/15 rounded-sm space-y-2 text-xs text-white/80">
          <p>
            Plan:{" "}
            <span className="text-ink font-semibold capitalize">
              {order.plan} ({siteSummary} · {order.lock_days}-day lock)
            </span>
          </p>
          <p>
            Pin Code: <span className="text-ink font-semibold">{order.pincode}</span>
          </p>
          <p>
            Amount: <span className="text-ink font-semibold">₹{totalRupees}</span>{" "}
            <span className="text-white/50">({order.status})</span>
          </p>
          <p className="flex items-center gap-2 pt-2 border-t border-white/10 text-accent">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Your Google Sheet &amp; My Maps link will arrive within 24 hours.
          </p>
        </div>

        <p className="text-xs text-white/65 leading-relaxed">
          Your confirmation and GST tax invoice are sent to your checkout email. Keep your order reference (
          <strong className="text-ink">{order.order_ref}</strong>) handy for support.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-11 px-5 bg-accent text-obsidian hover:bg-accent/90 rounded-sm text-xs font-bold inline-flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ping on WhatsApp
          </a>
          <Link
            href="/"
            className="w-full sm:w-auto min-h-11 px-5 border border-white/25 text-ink hover:bg-white/10 rounded-sm text-xs font-semibold inline-flex items-center justify-center"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}