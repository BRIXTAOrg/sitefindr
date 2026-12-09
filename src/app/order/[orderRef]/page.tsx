import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import { pgrst } from "@/lib/postgrest";

type OrderRow = {
  order_ref: string;
  plan: string;
  site_count: number;
  lock_days: number;
  pincode: string;
  status: "created" | "paid" | "delivered" | "cancelled" | "refunded";
  base_amount_paise: number;
  gst_amount_paise: number;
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

  const rows = await pgrst<OrderRow[]>(
    `orders?order_ref=eq.${encodeURIComponent(orderRef)}&select=order_ref,plan,site_count,lock_days,pincode,status,base_amount_paise,gst_amount_paise`
  ).catch(() => []);

  const order = rows[0];
  if (!order) {
    notFound();
  }

  const totalRupees = ((order.base_amount_paise + order.gst_amount_paise) / 100).toLocaleString(
    "en-IN",
    { minimumFractionDigits: 2 }
  );

  return (
    <main className="min-h-dvh bg-obsidian text-ink flex items-center justify-center px-5 py-16">
      <div className="max-w-lg w-full p-8 bg-navy-logo border border-white/15 rounded-sm space-y-6">
        <div className="space-y-3">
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
              {order.plan} ({order.site_count} sites allocated · {order.lock_days}-day lock)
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
            Your Google Sheet & My Maps link will arrive within 24 hours.
          </p>
        </div>

        <p className="text-xs text-white/65 leading-relaxed">
          We will send your confirmation and GST invoice to your checkout email once payment is confirmed. Keep your order reference (
          <strong className="text-ink">{order.order_ref}</strong>) handy if you need support.
        </p>

        <div className="flex gap-3 pt-2">
          <Link
            href="/"
            className="h-11 px-5 bg-ink text-navy-primary hover:bg-white/90 rounded-sm text-xs font-semibold inline-flex items-center"
          >
            Back to home
          </Link>
          <Link
            href="/contact"
            className="h-11 px-5 border border-white/25 text-ink hover:bg-white/10 rounded-sm text-xs font-semibold inline-flex items-center"
          >
            Contact support
          </Link>
        </div>
      </div>
    </main>
  );
}