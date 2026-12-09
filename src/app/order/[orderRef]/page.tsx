import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";

export default async function OrderSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderRef: string }>;
  searchParams: Promise<{ pin?: string; plan?: string; sites?: string }>;
}) {
  const { orderRef } = await params;
  const { pin, plan, sites } = await searchParams;

  return (
    <main className="min-h-dvh bg-obsidian text-ink flex items-center justify-center px-5 py-16">
      <div className="max-w-lg w-full p-8 bg-navy-logo border border-white/15 rounded-sm space-y-6">
        <div className="space-y-3">
          <CheckCircle2 className="w-8 h-8 text-accent" />
          <p className="eyebrow">Order Confirmed</p>
          <h1 className="font-display text-2xl md:text-3xl">
            <span className="font-light text-white/85">Order </span>
            <span className="font-extrabold text-ink">{orderRef}</span>
          </h1>
        </div>

        <div className="p-4 bg-obsidian border border-white/15 rounded-sm space-y-2 text-xs text-white/80">
          {plan && (
            <p>
              Plan:{" "}
              <span className="text-ink font-semibold">
                {plan} (Max {sites} sites)
              </span>
            </p>
          )}
          {pin && (
            <p>
              Pin Code: <span className="text-ink font-semibold">{pin}</span>
            </p>
          )}
          <p className="flex items-center gap-2 pt-2 border-t border-white/10 text-accent">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Your Google Sheet & My Maps link will arrive within 24 hours.
          </p>
        </div>

        <p className="text-xs text-white/65 leading-relaxed">
          We have sent your confirmation and GST invoice details to your email. Keep your order reference (
          <strong className="text-ink">{orderRef}</strong>) handy if you need to contact support.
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