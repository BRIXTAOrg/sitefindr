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
    <main className="min-h-dvh flex items-center justify-center px-5 py-16">
      <div className="max-w-lg w-full p-8 bg-navy-logo/70 border border-white/15 rounded-sm space-y-6">
        <div className="space-y-3">
          <CheckCircle2 className="w-8 h-8 text-[#0EA5E9]" />
          <p className="eyebrow">Order Confirmed</p>
          <h1 className="font-display text-2xl md:text-3xl">
            <span className="font-light text-white/85">Order </span>
            <span className="font-extrabold text-[#FCFCFD]">{orderRef}</span>
          </h1>
        </div>

        <div className="p-4 bg-[#07090C]/50 border border-white/10 rounded-sm space-y-2 text-xs text-white/75">
          {plan && <p>Plan: <span className="text-[#FCFCFD] font-semibold">{plan} ({sites} sites)</span></p>}
          {pin && <p>Pin Code: <span className="text-[#FCFCFD] font-semibold">{pin}</span></p>}
          <p className="flex items-center gap-2 pt-2 border-t border-white/10 text-[#0EA5E9]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Your Google Sheet & My Maps link will arrive within 24 hours.
          </p>
        </div>

        <p className="text-xs text-white/55 leading-relaxed">
          We have sent your confirmation and GST invoice details to your email. Keep your order reference (<strong className="text-white/80">{orderRef}</strong>) handy if you need to contact support.
        </p>

        <div className="flex gap-3 pt-2">
          <Link
            href="/"
            className="h-11 px-5 bg-ink text-navy-primary rounded-sm text-xs font-semibold inline-flex items-center"
          >
            Back to home
          </Link>
          <Link
            href="/contact"
            className="h-11 px-5 border border-white/20 text-[#FCFCFD] rounded-sm text-xs font-semibold inline-flex items-center"
          >
            Contact support
          </Link>
        </div>
      </div>
    </main>
  );
}