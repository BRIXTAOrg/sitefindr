"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { track } from "@/lib/analytics/track";

type TrialHighlightCardProps = {
  href: string;
  pin?: string;
  ctaLabel?: string;
  className?: string;
};

export default function TrialHighlightCard({
  href,
  pin,
  ctaLabel = "Try for ₹49 + GST",
  className = "",
}: TrialHighlightCardProps) {
  return (
    <div
      className={`sm-trial-glow rounded-sm border border-[#F5C542]/70 bg-linear-to-br from-[#231B07]/95 via-[#181307]/95 to-[#0D131C]/95 p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-sm bg-[#F5C542]/20 border border-[#F5C542]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F5C542]">
              Trial pack
            </span>
            <span className="text-[11px] font-medium text-[#F5C542]/90 tabular-nums">
              ₹57.82 incl. GST · 15-day lock
            </span>
          </div>
          <p className="font-display text-base sm:text-lg font-extrabold text-[#F5C542] leading-snug">
            Try 1 qualified site for ₹49 + GST
          </p>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            Same Google Sheet and My Maps delivery. One trial per WhatsApp number.
          </p>
        </div>

        <Link
          href={href}
          onClick={() => track("trial_click", { ...(pin ? { pin } : {}), plan: "trial" })}
          className="w-full sm:w-auto shrink-0 min-h-11 px-5 rounded-sm bg-[#F5C542] text-[#07090C] hover:bg-[#f7cf62] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {ctaLabel}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}